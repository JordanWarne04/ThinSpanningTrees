/**
 * Spectral thinness, worst-case Laplacian eigenvectors, and the circular
 * ladder construction separating combinatorial thinness O(1) from spectral
 * thinness Omega(sqrt(n)). Pure: no Vue, no DOM.
 */
import { EigenvalueDecomposition, Matrix, pseudoInverse } from 'ml-matrix'
import { bfsSpanningTree } from './concentration.ts'
import type { Point } from './instance.ts'
import type { Edge } from './mst.ts'
import { mulberry32 } from './random.ts'
import { effectiveResistances, weightedLaplacian, wilsonSample } from './resistance.ts'
import { spanningTreeByWeight, thinness, type WeightedEdge } from './thinness.ts'

export interface VoltageEnergyResult {
  treeEnergy: number
  referenceEnergy: number
  /** treeEnergy / referenceEnergy, or 0 when the voltage vector is constant. */
  ratio: number
}

/**
 * Evaluate the electrical power dissipated by an arbitrary voltage vector x in
 * both the unit-conductance tree T and the weighted reference graph z.
 */
export function evaluateVoltageEnergy(
  treeEdges: Edge[],
  referenceEdges: WeightedEdge[],
  voltages: number[],
): VoltageEnergyResult {
  let treeEnergy = 0
  for (const [u, v] of treeEdges) {
    const diff = voltages[u]! - voltages[v]!
    treeEnergy += diff * diff
  }
  let referenceEnergy = 0
  for (const { u, v, weight } of referenceEdges) {
    const diff = voltages[u]! - voltages[v]!
    referenceEnergy += weight * diff * diff
  }
  return {
    treeEnergy,
    referenceEnergy,
    ratio: referenceEnergy > 1e-12 ? treeEnergy / referenceEnergy : 0,
  }
}

/**
 * Exact closed-form effective resistance of a rung on the circular ladder C_m x K_2
 * with z_rail = 1 - 1/m and z_rung = 2/m, derived from its Fourier eigenvalues.
 */
export function fourierRungResistance(m: number): number {
  if (!Number.isInteger(m) || m < 3) {
    throw new RangeError(`ladder length m must be an integer >= 3, got ${m}`)
  }
  const wRail = 1 - 1 / m
  let sum = 0
  for (let k = 0; k < m; k += 1) {
    const s = Math.sin((Math.PI * k) / m)
    sum += 1 / (wRail * s * s + 1 / m)
  }
  return sum / (2 * m)
}

export interface SpectralThinnessResult {
  /** Largest generalized eigenvalue alpha_spec = max_{x perp 1} (x^T L_T x) / (x^T L_z x). */
  spectralThinness: number
  /** Maximising voltage vector x*, normalised to max_v |x*_v| = 1 and zero-mean. */
  worstVoltage: number[]
  /** Tree electrical energy (x*)^T L_T x*. */
  treeEnergy: number
  /** Reference electrical energy (x*)^T L_z x*. */
  referenceEnergy: number
}

/**
 * Compute exact spectral thinness alpha_spec(T, z) = lambda_max(L_z^{+/2} L_T L_z^{+/2})
 * and the worst-case voltage vector x* achieving that Rayleigh quotient.
 */
export function spectralThinness(
  n: number,
  treeEdges: Edge[],
  referenceEdges: WeightedEdge[],
): SpectralThinnessResult {
  const Lz = weightedLaplacian(n, referenceEdges)
  const LT = weightedLaplacian(n, treeEdges.map(([u, v]) => ({ u, v, weight: 1 })))
  const LzPinv = pseudoInverse(Lz)

  const eigG = new EigenvalueDecomposition(LzPinv, { assumeSymmetric: true })
  const V = eigG.eigenvectorMatrix
  const vals = eigG.realEigenvalues
  const Dhalf = Matrix.zeros(n, n)
  for (let i = 0; i < n; i += 1) {
    Dhalf.set(i, i, vals[i]! > 1e-12 ? Math.sqrt(vals[i]!) : 0)
  }
  const S = V.mmul(Dhalf).mmul(V.transpose())
  const M = S.mmul(LT).mmul(S)

  const eigM = new EigenvalueDecomposition(M, { assumeSymmetric: true })
  const mVals = eigM.realEigenvalues
  let maxIdx = 0
  for (let i = 1; i < n; i += 1) {
    if (mVals[i]! > mVals[maxIdx]!) {
      maxIdx = i
    }
  }
  const alphaSpec = mVals[maxIdx]!

  // Recover voltage vector x* = L_z^{+/2} v_max, centred and scaled to max |x*_i| = 1.
  const vMax = eigM.eigenvectorMatrix.getColumnVector(maxIdx)
  const rawX = S.mmul(vMax).to1DArray()
  const mean = rawX.reduce((s, x) => s + x, 0) / n
  const centered = rawX.map(x => x - mean)
  const maxAbs = Math.max(...centered.map(Math.abs), 1e-12)
  const worstVoltage = centered.map(x => x / maxAbs)

  const xCol = Matrix.columnVector(worstVoltage)
  const treeEnergy = xCol.transpose().mmul(LT).mmul(xCol).get(0, 0)
  const referenceEnergy = xCol.transpose().mmul(Lz).mmul(xCol).get(0, 0)

  return {
    spectralThinness: alphaSpec,
    worstVoltage,
    treeEnergy,
    referenceEnergy,
  }
}

export interface CircularLadderInstance {
  m: number
  n: number
  points: Point[]
  /** Valid Held-Karp LP weights: z_rail = 1 - 1/m, z_rung = 2/m (every vertex degree 2, every cut >= 2). */
  edges: WeightedEdge[]
  /** U-tree: outer path + inner path + 1 rung (combinatorial thinness <= 1/(1 - 1/m) + 0.5). */
  uTree: Edge[]
  /** Comb tree: outer path + all m rungs. */
  combTree: Edge[]
  /** Universal spectral lower bound R_eff^z(e_rung) valid for EVERY spanning tree. */
  rungResistance: number
  /** Proven analytical upper bound on combinatorial thinness of uTree for all m >= 3. */
  uTreeCombUpperBound: number
}

/**
 * Build the circular ladder C_m x K_2 (n = 2m vertices) with Held-Karp weights:
 *   z_rail = 1 - 1/m   on the 2m rail edges,
 *   z_rung = 2/m       on the m rungs.
 */
export function buildCircularLadder(m: number): CircularLadderInstance {
  if (!Number.isInteger(m) || m < 3 || m > 48) {
    throw new RangeError(`ladder length m must be an integer in [3, 48], got ${m}`)
  }
  const n = 2 * m
  const wRail = 1 - 1 / m
  const wRung = 2 / m

  const points: Point[] = []
  // Outer ring: 0..m-1, Inner ring: m..2m-1
  for (let i = 0; i < m; i += 1) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / m
    points.push({ x: 0.5 + 0.41 * Math.cos(angle), y: 0.5 + 0.41 * Math.sin(angle) })
  }
  for (let i = 0; i < m; i += 1) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / m
    points.push({ x: 0.5 + 0.22 * Math.cos(angle), y: 0.5 + 0.22 * Math.sin(angle) })
  }

  const edges: WeightedEdge[] = []
  for (let i = 0; i < m; i += 1) {
    edges.push({ u: i, v: (i + 1) % m, weight: wRail })
    edges.push({ u: m + i, v: m + ((i + 1) % m), weight: wRail })
    edges.push({ u: i, v: m + i, weight: wRung })
  }

  const uTree: Edge[] = [[0, m]]
  for (let i = 0; i < m - 1; i += 1) {
    uTree.push([i, i + 1])
    uTree.push([m + i, m + i + 1])
  }

  const combTree: Edge[] = []
  for (let i = 0; i < m - 1; i += 1) {
    combTree.push([i, i + 1])
  }
  for (let i = 0; i < m; i += 1) {
    combTree.push([i, m + i])
  }

  const res = effectiveResistances(n, edges)
  const rungEntry = res.find(e => e.v - e.u === m)!
  const uTreeCombUpperBound = 1 / wRail + 0.5

  return {
    m,
    n,
    points,
    edges,
    uTree,
    combTree,
    rungResistance: rungEntry.resistance,
    uTreeCombUpperBound,
  }
}

export interface LadderScalingPoint {
  m: number
  n: number
  /** Exact combinatorial thinness of uTree when n <= 12, else null. */
  exactComb: number | null
  /** Proven O(1) combinatorial thinness upper bound 1/(1 - 1/m) + 0.5 for uTree. */
  combUpperBound: number
  /** Exact universal spectral lower bound R_eff^z(rung) for ANY spanning tree. */
  rungResistance: number
  /** Exact spectral thinness alpha_spec(uTree, z). */
  uTreeSpectral: number
}

/** Evaluate the combinatorial vs. spectral thinness separation across ladder lengths m. */
export function ladderScalingCurve(lengths: number[]): LadderScalingPoint[] {
  return lengths.map((m) => {
    const ladder = buildCircularLadder(m)
    const spec = spectralThinness(ladder.n, ladder.uTree, ladder.edges)
    const exactComb = ladder.n <= 12 ? thinness(ladder.uTree, ladder.edges, ladder.n) : null
    return {
      m,
      n: ladder.n,
      exactComb,
      combUpperBound: ladder.uTreeCombUpperBound,
      rungResistance: ladder.rungResistance,
      uTreeSpectral: spec.spectralThinness,
    }
  })
}

export interface MethodThinnessSummary {
  id: string
  name: string
  deterministic: boolean
  meanComb: number
  minComb: number
  meanSpec: number
  minSpec: number
}

/**
 * Compare both combinatorial and spectral thinness across five spanning-tree
 * methods on the same graph: Max-entropy (lambda*), Uniform (lambda = 1),
 * Random MST, Greedy max-weight, and BFS.
 */
export function compareSpectralAndCombMethods(
  n: number,
  fittedEdges: WeightedEdge[],
  referenceEdges: WeightedEdge[],
  samples: number,
  seed = 42,
): MethodThinnessSummary[] {
  const uniformEdges = referenceEdges.map(({ u, v }) => ({ u, v, weight: 1 }))

  const evalRandomized = (
    id: string,
    name: string,
    sampler: (rng: () => number) => Edge[],
  ): MethodThinnessSummary => {
    const rng = mulberry32(seed)
    let sumComb = 0
    let minComb = Number.POSITIVE_INFINITY
    let sumSpec = 0
    let minSpec = Number.POSITIVE_INFINITY

    for (let s = 0; s < samples; s += 1) {
      const tree = sampler(rng)
      const c = thinness(tree, referenceEdges, n)
      const sp = spectralThinness(n, tree, referenceEdges).spectralThinness
      sumComb += c
      if (c < minComb) minComb = c
      sumSpec += sp
      if (sp < minSpec) minSpec = sp
    }
    return {
      id,
      name,
      deterministic: false,
      meanComb: sumComb / samples,
      minComb,
      meanSpec: sumSpec / samples,
      minSpec,
    }
  }

  const evalDeterministic = (id: string, name: string, tree: Edge[]): MethodThinnessSummary => {
    const c = thinness(tree, referenceEdges, n)
    const sp = spectralThinness(n, tree, referenceEdges).spectralThinness
    return {
      id,
      name,
      deterministic: true,
      meanComb: c,
      minComb: c,
      meanSpec: sp,
      minSpec: sp,
    }
  }

  return [
    evalRandomized('max-entropy', 'Max-entropy (λ*)', rng => wilsonSample(n, fittedEdges, rng)),
    evalRandomized('uniform', 'Uniform (λ = 1)', rng => wilsonSample(n, uniformEdges, rng)),
    evalRandomized('random-mst', 'Random MST', (rng) => {
      const randEdges = referenceEdges.map(({ u, v }) => ({ u, v, weight: rng() }))
      return spanningTreeByWeight(n, randEdges, 'min')
    }),
    evalDeterministic('greedy', 'Greedy max-weight', spanningTreeByWeight(n, referenceEdges, 'max')),
    evalDeterministic('bfs', 'BFS from A', bfsSpanningTree(n, referenceEdges, 0)),
  ]
}

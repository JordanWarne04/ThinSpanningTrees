/**
 * Negative dependence (edge contraction / Rayleigh monotonicity), cut-crossing
 * concentration against independent Bernoulli trials, and sampled thinness
 * distributions for lambda-random spanning trees. Pure: no Vue, no DOM.
 */
import { pseudoInverse } from 'ml-matrix'
import type { Edge } from './mst.ts'
import { mulberry32 } from './random.ts'
import { effectiveResistances, weightedLaplacian, wilsonSample } from './resistance.ts'
import {
  cutMass,
  evaluateCut,
  spanningTreeByWeight,
  thinness,
  treeCrossings,
  worstCut,
  type WeightedEdge,
  type WorstCut,
} from './thinness.ts'

export interface ConditionalEdgeMarginal {
  u: number
  v: number
  weight: number
  /** Unconditional inclusion probability Pr[e in T]. */
  unconditional: number
  /** Conditional inclusion probability Pr[e in T | f in T]. */
  conditional: number
  /** Shift Pr[e in T | f in T] - Pr[e in T] (always <= 0 for e != f). */
  delta: number
  /** Exact covariance Cov(X_e, X_f) = Pr[f in T] * delta (always <= 0 for e != f). */
  covariance: number
  isConditioned: boolean
}

/**
 * Exact conditional marginals Pr[e in T | f in T] obtained by contracting edge f
 * (setting its resistance to 0) and recomputing Kirchhoff's formula on G / f.
 * By Rayleigh's monotonicity principle, delta <= 0 for every edge e != f.
 */
export function conditionalMarginals(
  n: number,
  edges: WeightedEdge[],
  forcedEdgeIndex: number,
): ConditionalEdgeMarginal[] {
  if (forcedEdgeIndex < 0 || forcedEdgeIndex >= edges.length) {
    throw new RangeError(`forcedEdgeIndex ${forcedEdgeIndex} out of range for ${edges.length} edges`)
  }
  const base = effectiveResistances(n, edges)
  const forced = edges[forcedEdgeIndex]!
  const forcedProb = base[forcedEdgeIndex]!.probability

  // Contract forced.v into forced.u and reindex remaining n - 1 vertices.
  const keep = Math.min(forced.u, forced.v)
  const drop = Math.max(forced.u, forced.v)
  const remap = (vertex: number): number => {
    const merged = vertex === drop ? keep : vertex
    return merged > drop ? merged - 1 : merged
  }

  const contractedEdges: WeightedEdge[] = []
  for (let i = 0; i < edges.length; i += 1) {
    if (i === forcedEdgeIndex) {
      continue
    }
    const e = edges[i]!
    const ru = remap(e.u)
    const rv = remap(e.v)
    if (ru !== rv) {
      contractedEdges.push({ u: ru, v: rv, weight: e.weight })
    }
  }

  const pinv = n > 2 ? pseudoInverse(weightedLaplacian(n - 1, contractedEdges)) : null

  return base.map((entry, idx) => {
    if (idx === forcedEdgeIndex) {
      const delta = 1 - entry.probability
      return {
        u: entry.u,
        v: entry.v,
        weight: entry.weight,
        unconditional: entry.probability,
        conditional: 1,
        delta,
        covariance: entry.probability * (1 - entry.probability),
        isConditioned: true,
      }
    }
    const ru = remap(entry.u)
    const rv = remap(entry.v)
    let conditional = 0
    if (ru !== rv && pinv) {
      const raw = pinv.get(ru, ru) + pinv.get(rv, rv) - 2 * pinv.get(ru, rv)
      conditional = Math.min(1, Math.max(0, entry.weight * Math.max(0, raw)))
    }
    const delta = conditional - entry.probability
    return {
      u: entry.u,
      v: entry.v,
      weight: entry.weight,
      unconditional: entry.probability,
      conditional,
      delta,
      covariance: forcedProb * delta,
      isConditioned: false,
    }
  })
}

export interface ThinnessSampleStats {
  samples: number
  values: number[]
  min: number
  median: number
  mean: number
  p95: number
  max: number
  bestTree: Edge[]
  bestTreeWorstCut: WorstCut
}

/**
 * Draw `samples` independent trees via Wilson's algorithm using `samplingEdges`
 * and compute exact thinness of each tree against `referenceEdges`.
 */
export function sampleThinnessDistribution(
  n: number,
  samplingEdges: WeightedEdge[],
  referenceEdges: WeightedEdge[],
  samples: number,
  seed = 1,
): ThinnessSampleStats {
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`samples must be a positive integer, got ${samples}`)
  }
  const random = mulberry32(seed)
  const values: number[] = []
  let bestVal = Number.POSITIVE_INFINITY
  let bestTree: Edge[] = []

  for (let s = 0; s < samples; s += 1) {
    const tree = wilsonSample(n, samplingEdges, random)
    const alpha = thinness(tree, referenceEdges, n)
    values.push(alpha)
    if (alpha < bestVal) {
      bestVal = alpha
      bestTree = tree
    }
  }

  const sorted = [...values].sort((a, b) => a - b)
  const mean = values.reduce((sum, v) => sum + v, 0) / samples
  const median = sorted[Math.floor(samples / 2)]!
  const p95 = sorted[Math.min(samples - 1, Math.floor(samples * 0.95))]!

  return {
    samples,
    values,
    min: sorted[0]!,
    median,
    mean,
    p95,
    max: sorted[samples - 1]!,
    bestTree,
    bestTreeWorstCut: worstCut(bestTree, referenceEdges, n),
  }
}

export interface CutConcentrationResult {
  /** Expected crossings sum_{e in delta(S)} q_e. */
  expectedCrossings: number
  /** Reference mass z(delta(S)). */
  referenceMass: number
  /** Empirical mean of |T cap delta(S)| across sampled trees. */
  empiricalMean: number
  /** Empirical variance of |T cap delta(S)| across sampled trees. */
  empiricalVariance: number
  /** Exact variance sum_{e in delta(S)} q_e (1 - q_e) of independent Bernoulli trials with same marginals. */
  independentVariance: number
  /** Exact pmf of independent Bernoulli trials vs empirical tree crossing frequencies, indexed by k = 0..m_cut. */
  distribution: { crossings: number, treeProb: number, independentProb: number }[]
}

/**
 * Compare the empirical crossing distribution of |T cap delta(S)| under lambda-random
 * spanning trees against independent Bernoulli(q_e) coin flips with the same marginals.
 */
export function evaluateCutConcentration(
  n: number,
  samplingEdges: WeightedEdge[],
  referenceEdges: WeightedEdge[],
  inS: boolean[],
  samples: number,
  seed = 1,
): CutConcentrationResult {
  const exact = effectiveResistances(n, samplingEdges)
  const cutProbs = exact
    .filter(e => inS[e.u] !== inS[e.v])
    .map(e => e.probability)

  const expectedCrossings = cutProbs.reduce((s, q) => s + q, 0)
  const independentVariance = cutProbs.reduce((s, q) => s + q * (1 - q), 0)
  const referenceMass = cutMass(referenceEdges, inS)

  // Exact Poisson-binomial PMF for independent Bernoulli(q_e) trials via DP.
  let indepPmf = [1]
  for (const q of cutProbs) {
    const next = new Array<number>(indepPmf.length + 1).fill(0)
    for (let k = 0; k < indepPmf.length; k += 1) {
      next[k]! += indepPmf[k]! * (1 - q)
      next[k + 1]! += indepPmf[k]! * q
    }
    indepPmf = next
  }

  const counts = new Array<number>(cutProbs.length + 1).fill(0)
  const random = mulberry32(seed)
  let sumCrossings = 0
  let sumSqCrossings = 0
  for (let s = 0; s < samples; s += 1) {
    const tree = wilsonSample(n, samplingEdges, random)
    const k = treeCrossings(tree, inS)
    counts[k]! += 1
    sumCrossings += k
    sumSqCrossings += k * k
  }

  const empiricalMean = sumCrossings / samples
  const empiricalVariance = Math.max(0, sumSqCrossings / samples - empiricalMean * empiricalMean)

  const distribution = indepPmf.map((independentProb, crossings) => ({
    crossings,
    treeProb: (counts[crossings] ?? 0) / samples,
    independentProb,
  }))

  return {
    expectedCrossings,
    referenceMass,
    empiricalMean,
    empiricalVariance,
    independentVariance,
    distribution,
  }
}

/**
 * Multiplicative Chernoff upper bound on Pr[X >= alpha * mu] for alpha >= 1:
 *   exact form:      (e^(alpha - 1) / alpha^alpha)^mu
 *   simplified form: (e / alpha)^(alpha * mu)
 */
export function chernoffUpperBound(
  mean: number,
  alpha: number,
): { exact: number, simplified: number } {
  if (!(mean > 0) || !(alpha >= 1)) {
    throw new RangeError(`expected mean > 0 and alpha >= 1, got (${mean}, ${alpha})`)
  }
  const exact = Math.min(1, Math.exp(mean * (alpha - 1 - alpha * Math.log(alpha))))
  const simplified = Math.min(1, Math.exp(mean * alpha * (1 - Math.log(alpha))))
  return { exact, simplified }
}

export interface KargerFrame {
  step: number
  /** Each supernode is the sorted list of original vertex indices merged into it. */
  supernodes: number[][]
  /** Remaining multigraph edges between supernode indices. */
  edges: { u: number, v: number }[]
  /** Original edge contracted to reach this frame, if any. */
  contractedLabel: string | null
  message: string
}

function vertexLetter(index: number): string {
  return String.fromCharCode(65 + index)
}

/**
 * Record a reproducible trace of Karger's random edge contraction algorithm
 * until only 2 supernodes remain, exposing a cut of the graph.
 */
export function kargerContractionTrace(
  n: number,
  edges: Edge[],
  seed = 1,
): { frames: KargerFrame[], finalCutSize: number } {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`Karger contraction needs at least 2 vertices, got ${n}`)
  }
  const random = mulberry32(seed)
  let supernodes: number[][] = Array.from({ length: n }, (_, i) => [i])
  let activeEdges: { u: number, v: number }[] = edges.map(([u, v]) => ({ u, v }))

  const frames: KargerFrame[] = [{
    step: 0,
    supernodes: supernodes.map(g => [...g]),
    edges: activeEdges.map(e => ({ ...e })),
    contractedLabel: null,
    message: `Start with ${n} vertices and ${activeEdges.length} edges.`,
  }]

  let step = 0
  while (supernodes.length > 2 && activeEdges.length > 0) {
    step += 1
    const pick = Math.floor(random() * activeEdges.length)
    const chosen = activeEdges[pick]!
    const keep = Math.min(chosen.u, chosen.v)
    const drop = Math.max(chosen.u, chosen.v)

    const labelKeep = supernodes[keep]!.map(vertexLetter).join('')
    const labelDrop = supernodes[drop]!.map(vertexLetter).join('')
    const contractedLabel = `${labelKeep}-${labelDrop}`

    const merged = [...supernodes[keep]!, ...supernodes[drop]!].sort((a, b) => a - b)
    supernodes = supernodes
      .map((group, idx) => (idx === keep ? merged : group))
      .filter((_, idx) => idx !== drop)

    const remap = (idx: number): number => {
      const target = idx === drop ? keep : idx
      return target > drop ? target - 1 : target
    }

    activeEdges = activeEdges
      .map(({ u, v }) => ({ u: remap(u), v: remap(v) }))
      .filter(({ u, v }) => u !== v)

    frames.push({
      step,
      supernodes: supernodes.map(g => [...g]),
      edges: activeEdges.map(e => ({ ...e })),
      contractedLabel,
      message: `Contracted ${contractedLabel}: ${supernodes.length} supernodes and ${activeEdges.length} edges remain.`,
    })
  }

  return { frames, finalCutSize: activeEdges.length }
}

/** Deterministic breadth-first spanning tree rooted at `root`. */
export function bfsSpanningTree(n: number, edges: WeightedEdge[], root = 0): Edge[] {
  const adjacency: number[][] = Array.from({ length: n }, () => [])
  for (const { u, v } of edges) {
    adjacency[u]!.push(v)
    adjacency[v]!.push(u)
  }
  for (const list of adjacency) {
    list.sort((a, b) => a - b)
  }

  const visited = new Array<boolean>(n).fill(false)
  const queue = [root]
  visited[root] = true
  const tree: Edge[] = []

  while (queue.length > 0) {
    const current = queue.shift()!
    for (const next of adjacency[current]!) {
      if (!visited[next]) {
        visited[next] = true
        queue.push(next)
        tree.push(current < next ? [current, next] : [next, current])
      }
    }
  }
  if (tree.length !== n - 1) {
    throw new RangeError('graph must be connected to build a BFS spanning tree')
  }
  return tree
}

/** Draw `samples` random-weight Kruskal MSTs and compute their thinness against `referenceEdges`. */
export function sampleRandomMstDistribution(
  n: number,
  supportEdges: WeightedEdge[],
  referenceEdges: WeightedEdge[],
  samples: number,
  seed = 1,
): ThinnessSampleStats {
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`samples must be a positive integer, got ${samples}`)
  }
  const random = mulberry32(seed)
  const values: number[] = []
  let bestVal = Number.POSITIVE_INFINITY
  let bestTree: Edge[] = []

  for (let s = 0; s < samples; s += 1) {
    const randomized: WeightedEdge[] = supportEdges.map(({ u, v }) => ({
      u,
      v,
      weight: random(),
    }))
    const tree = spanningTreeByWeight(n, randomized, 'min')
    const alpha = thinness(tree, referenceEdges, n)
    values.push(alpha)
    if (alpha < bestVal) {
      bestVal = alpha
      bestTree = tree
    }
  }

  const sorted = [...values].sort((a, b) => a - b)
  const mean = values.reduce((sum, v) => sum + v, 0) / samples
  return {
    samples,
    values,
    min: sorted[0]!,
    median: sorted[Math.floor(samples / 2)]!,
    mean,
    p95: sorted[Math.min(samples - 1, Math.floor(samples * 0.95))]!,
    max: sorted[samples - 1]!,
    bestTree,
    bestTreeWorstCut: worstCut(bestTree, referenceEdges, n),
  }
}

export interface CutScatterPoint {
  mass: number
  crossings: number
  ratio: number
  subsetLabel: string
}

/** Enumerate all 2^(n-1) - 1 proper cuts of `tree` against `referenceEdges`. */
export function allCutRatios(
  tree: Edge[],
  referenceEdges: WeightedEdge[],
  n: number,
): CutScatterPoint[] {
  const points: CutScatterPoint[] = []
  for (let mask = 1; mask < (1 << (n - 1)); mask += 1) {
    const inS = Array.from({ length: n }, (_, i) => i > 0 && Boolean(mask & (1 << (i - 1))))
    const evalRes = evaluateCut(tree, referenceEdges, inS)
    const members = inS.flatMap((flag, i) => (flag ? [vertexLetter(i)] : []))
    points.push({
      mass: evalRes.mass,
      crossings: evalRes.treeCrossings,
      ratio: evalRes.ratio,
      subsetLabel: `{${members.join(', ')}}`,
    })
  }
  return points
}

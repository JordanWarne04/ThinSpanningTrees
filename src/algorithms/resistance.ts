/**
 * Effective resistance, Kirchhoff's spanning-tree marginals, and Wilson's
 * algorithm for sampling lambda-random spanning trees. Pure: no Vue, no DOM.
 */
import { Matrix, pseudoInverse } from 'ml-matrix'
import type { Edge } from './mst.ts'
import { mulberry32 } from './random.ts'
import type { WeightedEdge } from './thinness.ts'

export interface EdgeResistance {
  u: number
  v: number
  /** Conductance lambda_e > 0. */
  weight: number
  /** Effective resistance R_eff(e) = (chi_u - chi_v)^T L^+ (chi_u - chi_v). */
  resistance: number
  /** Kirchhoff inclusion probability q_e = lambda_e * R_eff(e) in (0, 1]. */
  probability: number
}

export interface EdgeFrequency extends EdgeResistance {
  /** Number of sampled trees containing this edge. */
  count: number
  /** Empirical inclusion frequency count / samples. */
  empirical: number
}

export interface EdgeCurrent {
  /** Directed from higher potential to lower potential. */
  from: number
  to: number
  /** Conductance lambda_e. */
  weight: number
  /** Non-negative current magnitude |lambda_e * (phi_from - phi_to)|. */
  current: number
}

export interface ElectricalFlowResult {
  source: number
  sink: number
  /** Vertex potentials shifted so potentials[sink] === 0 and potentials[source] === effectiveResistance. */
  potentials: number[]
  effectiveResistance: number
  edgeCurrents: EdgeCurrent[]
  /** Maximum KCL residual across all vertices (should be near machine epsilon). */
  maxKclResidual: number
}

export type WilsonFrameKind = 'init' | 'start' | 'step' | 'erase' | 'join' | 'done'

export interface WilsonTraceFrame {
  kind: WilsonFrameKind
  message: string
  treeEdges: Edge[]
  walkPath: number[]
  erasedLoop: number[]
  activeVertex: number
}

export interface ConvergencePoint {
  samples: number
  maxError: number
  rmse: number
}

/** Build the weighted graph Laplacian L_lambda = sum_e lambda_e (chi_u - chi_v)(chi_u - chi_v)^T. */
export function weightedLaplacian(n: number, edges: WeightedEdge[]): Matrix {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`graph needs at least 2 vertices, got ${n}`)
  }
  const laplacian = Matrix.zeros(n, n)
  for (const { u, v, weight } of edges) {
    if (u === v || u < 0 || v < 0 || u >= n || v >= n) {
      throw new RangeError(`invalid edge (${u}, ${v}) for ${n} vertices`)
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new RangeError(`conductance must be positive and finite, got ${weight}`)
    }
    laplacian.set(u, u, laplacian.get(u, u) + weight)
    laplacian.set(v, v, laplacian.get(v, v) + weight)
    laplacian.set(u, v, laplacian.get(u, v) - weight)
    laplacian.set(v, u, laplacian.get(v, u) - weight)
  }
  return laplacian
}

/**
 * Compute effective resistance R_eff(e) and Kirchhoff inclusion probability
 * q_e = lambda_e * R_eff(e) for every edge in a connected graph.
 */
export function effectiveResistances(n: number, edges: WeightedEdge[]): EdgeResistance[] {
  const laplacian = weightedLaplacian(n, edges)
  const pinv = pseudoInverse(laplacian)

  return edges.map(({ u, v, weight }) => {
    const raw = pinv.get(u, u) + pinv.get(v, v) - 2 * pinv.get(u, v)
    const resistance = Math.max(0, raw)
    const probability = Math.min(1, Math.max(0, weight * resistance))
    return { u, v, weight, resistance, probability }
  })
}

interface Neighbor {
  to: number
  cumulativeWeight: number
}

function buildAdjacency(n: number, edges: WeightedEdge[]): Neighbor[][] {
  const lists: { to: number, weight: number }[][] = Array.from({ length: n }, () => [])
  for (const { u, v, weight } of edges) {
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new RangeError(`conductance must be positive and finite, got ${weight}`)
    }
    lists[u]!.push({ to: v, weight })
    lists[v]!.push({ to: u, weight })
  }
  return lists.map((neighbors) => {
    let total = 0
    return neighbors.map((nb) => {
      total += nb.weight
      return { to: nb.to, cumulativeWeight: total }
    })
  })
}

function pickNeighbor(neighbors: Neighbor[], random: () => number): number {
  const total = neighbors[neighbors.length - 1]!.cumulativeWeight
  const target = random() * total
  for (const nb of neighbors) {
    if (target < nb.cumulativeWeight) {
      return nb.to
    }
  }
  return neighbors[neighbors.length - 1]!.to
}

/**
 * Wilson's algorithm (1996) for exact sampling from the lambda-random spanning
 * tree distribution Pr[T] proportional to prod_{e in T} lambda_e.
 */
export function wilsonSample(
  n: number,
  edges: WeightedEdge[],
  random: () => number,
  root = 0,
): Edge[] {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`graph needs at least 2 vertices, got ${n}`)
  }
  const adjacency = buildAdjacency(n, edges)
  for (let v = 0; v < n; v += 1) {
    if (adjacency[v]!.length === 0) {
      throw new RangeError(`vertex ${v} is isolated; graph must be connected`)
    }
  }

  const inTree = new Array<boolean>(n).fill(false)
  const next = new Array<number>(n).fill(-1)
  inTree[root] = true

  for (let start = 0; start < n; start += 1) {
    if (inTree[start]) {
      continue
    }
    // Random walk until hitting the current tree; overwriting next[u] erases loops.
    let current = start
    while (!inTree[current]) {
      const step = pickNeighbor(adjacency[current]!, random)
      next[current] = step
      current = step
    }
    // Commit the loop-erased path from start to the tree.
    current = start
    while (!inTree[current]) {
      inTree[current] = true
      current = next[current]!
    }
  }

  const tree: Edge[] = []
  for (let v = 0; v < n; v += 1) {
    if (v !== root) {
      const parent = next[v]!
      tree.push(v < parent ? [v, parent] : [parent, v])
    }
  }
  return tree
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u}-${v}` : `${v}-${u}`
}

/** Draw `samples` independent trees with Wilson's algorithm and compare against Kirchhoff's prediction. */
export function empiricalEdgeFrequencies(
  n: number,
  edges: WeightedEdge[],
  samples: number,
  seed = 1,
): { edges: EdgeFrequency[], maxError: number, lastTree: Edge[] } {
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`samples must be a positive integer, got ${samples}`)
  }
  const exact = effectiveResistances(n, edges)
  const counts = new Map<string, number>()
  for (const { u, v } of edges) {
    counts.set(edgeKey(u, v), 0)
  }

  const random = mulberry32(seed)
  let lastTree: Edge[] = []
  for (let s = 0; s < samples; s += 1) {
    lastTree = wilsonSample(n, edges, random)
    for (const [u, v] of lastTree) {
      const key = edgeKey(u, v)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }

  let maxError = 0
  const results: EdgeFrequency[] = exact.map((entry) => {
    const count = counts.get(edgeKey(entry.u, entry.v)) ?? 0
    const empirical = count / samples
    const error = Math.abs(empirical - entry.probability)
    if (error > maxError) {
      maxError = error
    }
    return { ...entry, count, empirical }
  })

  return { edges: results, maxError, lastTree }
}

/**
 * Compute vertex potentials and directed edge currents when 1 unit of current
 * is injected at `source` and extracted at `sink`.
 */
export function electricalFlow(
  n: number,
  edges: WeightedEdge[],
  source: number,
  sink: number,
): ElectricalFlowResult {
  if (source === sink || source < 0 || sink < 0 || source >= n || sink >= n) {
    throw new RangeError(`invalid terminals (${source}, ${sink}) for ${n} vertices`)
  }
  const laplacian = weightedLaplacian(n, edges)
  const pinv = pseudoInverse(laplacian)

  const rawPotentials = Array.from({ length: n }, (_, v) =>
    pinv.get(v, source) - pinv.get(v, sink))
  const sinkPotential = rawPotentials[sink]!
  const potentials = rawPotentials.map(p => p - sinkPotential)
  const effectiveResistance = Math.max(0, potentials[source]!)

  const netOut = new Array<number>(n).fill(0)
  const edgeCurrents: EdgeCurrent[] = edges.map(({ u, v, weight }) => {
    const diff = potentials[u]! - potentials[v]!
    const signedCurrent = weight * diff
    netOut[u]! += signedCurrent
    netOut[v]! -= signedCurrent
    return signedCurrent >= 0
      ? { from: u, to: v, weight, current: signedCurrent }
      : { from: v, to: u, weight, current: -signedCurrent }
  })

  let maxKclResidual = 0
  for (let v = 0; v < n; v += 1) {
    const expected = v === source ? 1 : v === sink ? -1 : 0
    const residual = Math.abs(netOut[v]! - expected)
    if (residual > maxKclResidual) {
      maxKclResidual = residual
    }
  }

  return {
    source,
    sink,
    potentials,
    effectiveResistance,
    edgeCurrents,
    maxKclResidual,
  }
}

function cityName(index: number): string {
  return String.fromCharCode(65 + index)
}

/**
 * Record a step-by-step trace of Wilson's algorithm (random walk steps, loop
 * erasures, and loop-free paths joining the growing spanning tree).
 */
export function wilsonTrace(
  n: number,
  edges: WeightedEdge[],
  random: () => number,
  root = 0,
  maxSteps = 400,
): { frames: WilsonTraceFrame[], tree: Edge[] } {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`graph needs at least 2 vertices, got ${n}`)
  }
  const adjacency = buildAdjacency(n, edges)
  for (let v = 0; v < n; v += 1) {
    if (adjacency[v]!.length === 0) {
      throw new RangeError(`vertex ${v} is isolated; graph must be connected`)
    }
  }

  const inTree = new Array<boolean>(n).fill(false)
  inTree[root] = true
  const treeEdges: Edge[] = []
  const frames: WilsonTraceFrame[] = [{
    kind: 'init',
    message: `Root the tree at ${cityName(root)}.`,
    treeEdges: [],
    walkPath: [],
    erasedLoop: [],
    activeVertex: root,
  }]

  let totalWalkSteps = 0
  for (let start = 0; start < n; start += 1) {
    if (inTree[start]) {
      continue
    }
    let path: number[] = [start]
    frames.push({
      kind: 'start',
      message: `Start a weighted random walk from ${cityName(start)}.`,
      treeEdges: [...treeEdges],
      walkPath: [...path],
      erasedLoop: [],
      activeVertex: start,
    })

    while (!inTree[path[path.length - 1]!] && totalWalkSteps < maxSteps) {
      const current = path[path.length - 1]!
      const nextVertex = pickNeighbor(adjacency[current]!, random)
      totalWalkSteps += 1

      const loopIdx = path.indexOf(nextVertex)
      if (loopIdx !== -1) {
        const erased = [...path.slice(loopIdx), nextVertex]
        path = path.slice(0, loopIdx + 1)
        frames.push({
          kind: 'erase',
          message: `Walk revisited ${cityName(nextVertex)}; erased loop ${erased.map(cityName).join(' -> ')}.`,
          treeEdges: [...treeEdges],
          walkPath: [...path],
          erasedLoop: erased,
          activeVertex: nextVertex,
        })
      }
      else {
        path = [...path, nextVertex]
        if (inTree[nextVertex]) {
          for (let i = 0; i < path.length - 1; i += 1) {
            const u = path[i]!
            const v = path[i + 1]!
            inTree[u] = true
            treeEdges.push(u < v ? [u, v] : [v, u])
          }
          frames.push({
            kind: 'join',
            message: `Reached the tree at ${cityName(nextVertex)}; added ${path.length - 1} loop-free edge${path.length - 1 === 1 ? '' : 's'}.`,
            treeEdges: [...treeEdges],
            walkPath: [...path],
            erasedLoop: [],
            activeVertex: nextVertex,
          })
        }
        else {
          frames.push({
            kind: 'step',
            message: `Walk stepped from ${cityName(current)} to ${cityName(nextVertex)}.`,
            treeEdges: [...treeEdges],
            walkPath: [...path],
            erasedLoop: [],
            activeVertex: nextVertex,
          })
        }
      }
    }
  }

  frames.push({
    kind: 'done',
    message: `All ${n} vertices connected with ${treeEdges.length} edges.`,
    treeEdges: [...treeEdges],
    walkPath: [],
    erasedLoop: [],
    activeVertex: root,
  })

  return { frames, tree: treeEdges }
}

/**
 * Run a single deterministic Wilson sampling stream up to max(checkpoints) and
 * record max error and RMSE against Kirchhoff's exact probabilities at each checkpoint.
 */
export function convergenceCurve(
  n: number,
  edges: WeightedEdge[],
  checkpoints: number[],
  seed = 1,
): ConvergencePoint[] {
  const sorted = [...checkpoints].sort((a, b) => a - b)
  const maxSamples = sorted[sorted.length - 1] ?? 0
  if (maxSamples < 1) {
    return []
  }

  const exact = effectiveResistances(n, edges)
  const counts = new Map<string, number>()
  for (const { u, v } of edges) {
    counts.set(edgeKey(u, v), 0)
  }

  const random = mulberry32(seed)
  const results: ConvergencePoint[] = []
  let nextIdx = 0

  for (let s = 1; s <= maxSamples; s += 1) {
    const tree = wilsonSample(n, edges, random)
    for (const [u, v] of tree) {
      const key = edgeKey(u, v)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    if (s === sorted[nextIdx]) {
      let maxError = 0
      let sumSq = 0
      for (const entry of exact) {
        const empirical = (counts.get(edgeKey(entry.u, entry.v)) ?? 0) / s
        const err = Math.abs(empirical - entry.probability)
        if (err > maxError) {
          maxError = err
        }
        sumSq += err * err
      }
      results.push({
        samples: s,
        maxError,
        rmse: Math.sqrt(sumSq / exact.length),
      })
      nextIdx += 1
    }
  }

  return results
}

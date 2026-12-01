/**
 * Cuts, cut ratios, and thinness of spanning trees. Pure: no Vue, no DOM.
 * Worst cuts are found by exhaustive enumeration, which is exact for the
 * small graphs used in the article.
 */
import type { Edge } from './mst.ts'

export interface WeightedEdge {
  u: number
  v: number
  weight: number
}

const MAX_ENUMERATION_VERTICES = 16

/** Total reference weight crossing the cut defined by `inS`. */
export function cutMass(edges: WeightedEdge[], inS: boolean[]): number {
  let mass = 0
  for (const { u, v, weight } of edges) {
    if (inS[u] !== inS[v]) {
      mass += weight
    }
  }
  return mass
}

/** Number of tree edges crossing the cut. */
export function treeCrossings(tree: Edge[], inS: boolean[]): number {
  let count = 0
  for (const [u, v] of tree) {
    if (inS[u] !== inS[v]) {
      count += 1
    }
  }
  return count
}

export interface CutEvaluation {
  treeCrossings: number
  mass: number
  /** treeCrossings / mass; Infinity when the reference mass is zero. */
  ratio: number
}

/** Evaluate one proper, non-empty cut. */
export function evaluateCut(tree: Edge[], edges: WeightedEdge[], inS: boolean[]): CutEvaluation {
  const inside = inS.filter(Boolean).length
  if (inside === 0 || inside === inS.length) {
    throw new RangeError('a cut needs at least one vertex on each side')
  }
  const mass = cutMass(edges, inS)
  const crossings = treeCrossings(tree, inS)
  return {
    treeCrossings: crossings,
    mass,
    ratio: mass > 0 ? crossings / mass : Number.POSITIVE_INFINITY,
  }
}

export interface WorstCut extends CutEvaluation {
  inS: boolean[]
}

/**
 * The cut with the highest ratio, over all 2^(n-1) - 1 proper cuts.
 * Vertex 0 is kept outside S, which loses nothing by symmetry.
 */
export function worstCut(tree: Edge[], edges: WeightedEdge[], n: number): WorstCut {
  if (!Number.isInteger(n) || n < 2 || n > MAX_ENUMERATION_VERTICES) {
    throw new RangeError(`cut enumeration handles 2 to ${MAX_ENUMERATION_VERTICES} vertices, got ${n}`)
  }
  let worst: WorstCut | null = null
  for (let mask = 1; mask < (1 << (n - 1)); mask += 1) {
    const inS = Array.from({ length: n }, (_, i) => i > 0 && Boolean(mask & (1 << (i - 1))))
    const evaluation = evaluateCut(tree, edges, inS)
    if (worst === null || evaluation.ratio > worst.ratio) {
      worst = { ...evaluation, inS }
    }
  }
  return worst!
}

/** Thinness of a tree: its worst cut ratio. */
export function thinness(tree: Edge[], edges: WeightedEdge[], n: number): number {
  return worstCut(tree, edges, n).ratio
}

/** Whether `edges` form a spanning tree on n vertices. */
export function isSpanningTree(n: number, edges: Edge[]): boolean {
  if (edges.length !== n - 1) {
    return false
  }
  const parent = Array.from({ length: n }, (_, i) => i)
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!
      x = parent[x]!
    }
    return x
  }
  let components = n
  for (const [u, v] of edges) {
    const rootU = find(u)
    const rootV = find(v)
    if (rootU === rootV) {
      return false
    }
    parent[rootU] = rootV
    components -= 1
  }
  return components === 1
}

/** Spanning tree over the given edge list, greedily preferring heavy or light edges. */
export function spanningTreeByWeight(
  n: number,
  edges: WeightedEdge[],
  mode: 'max' | 'min',
): Edge[] {
  const sorted = [...edges].sort((a, b) =>
    mode === 'max' ? b.weight - a.weight : a.weight - b.weight)

  const parent = Array.from({ length: n }, (_, i) => i)
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!
      x = parent[x]!
    }
    return x
  }

  const tree: Edge[] = []
  for (const { u, v } of sorted) {
    const rootU = find(u)
    const rootV = find(v)
    if (rootU !== rootV) {
      parent[rootU] = rootV
      tree.push([u, v])
      if (tree.length === n - 1) {
        break
      }
    }
  }
  if (tree.length !== n - 1) {
    throw new RangeError('the edge list does not connect all vertices')
  }
  return tree
}

/** Combine directed LP arcs into undirected edge weights: z(u,v) = x(u,v) + x(v,u). */
export function symmetrizedShadow(
  arcs: { u: number, v: number, value: number }[],
  epsilon = 1e-6,
): WeightedEdge[] {
  const combined = new Map<string, WeightedEdge>()
  for (const { u, v, value } of arcs) {
    const [a, b] = u < v ? [u, v] : [v, u]
    const key = `${a}-${b}`
    const existing = combined.get(key)
    if (existing) {
      existing.weight += value
    }
    else {
      combined.set(key, { u: a, v: b, weight: value })
    }
  }
  return [...combined.values()].filter(edge => edge.weight > epsilon)
}

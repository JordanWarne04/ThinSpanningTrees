/**
 * Thin-tree rounding for metric ATSP: cheapest orientation, degree imbalances,
 * min-cost integer circulation LP for glpk.js, directed Eulerian traversal,
 * shortcutting, and the (2*alpha + beta) theoretical bound. Pure: no Vue, no DOM.
 */
import type { LP } from 'glpk.js'
import type { Edge } from './mst.ts'
import { spanningTreeByWeight, type WeightedEdge } from './thinness.ts'

/** Subset of GLPK constants needed to build the min-cost circulation LP. */
export interface CirculationGlpkConstants {
  GLP_MIN: number
  GLP_FX: number
  GLP_LO: number
}

export interface OrientedArc {
  u: number
  v: number
  cost: number
}

export interface VertexImbalance {
  vertex: number
  inDegree: number
  outDegree: number
  /** outDegree - inDegree: positive means excess departures, negative means excess arrivals. */
  balance: number
}

export interface CirculationArc {
  u: number
  v: number
  multiplicity: number
  cost: number
}

export interface CirculationSolution {
  arcs: CirculationArc[]
  augmentation: CirculationArc[]
  treeCost: number
  augmentationCost: number
  totalCost: number
  isIntegral: boolean
  isBalanced: boolean
}

export interface CandidateTree {
  id: string
  name: string
  edges: Edge[]
}

export function flowVarName(u: number, v: number): string {
  return `f_${u}_${v}`
}

export function parseFlowVarName(name: string): { u: number, v: number } | null {
  const match = /^f_(\d+)_(\d+)$/.exec(name)
  return match ? { u: Number(match[1]), v: Number(match[2]) } : null
}

/** Orient every undirected tree edge in whichever direction costs less. */
export function orientTreeCheapest(tree: Edge[], cost: number[][]): OrientedArc[] {
  return tree.map(([u, v]) => (
    cost[u]![v]! <= cost[v]![u]!
      ? { u, v, cost: cost[u]![v]! }
      : { u: v, v: u, cost: cost[v]![u]! }
  ))
}

/** Compute incoming degree, outgoing degree, and net imbalance at every city. */
export function degreeImbalances(n: number, oriented: OrientedArc[]): VertexImbalance[] {
  const inDegree = new Array<number>(n).fill(0)
  const outDegree = new Array<number>(n).fill(0)
  for (const { u, v } of oriented) {
    outDegree[u]! += 1
    inDegree[v]! += 1
  }
  return Array.from({ length: n }, (_, vertex) => ({
    vertex,
    inDegree: inDegree[vertex]!,
    outDegree: outDegree[vertex]!,
    balance: outDegree[vertex]! - inDegree[vertex]!,
  }))
}

/**
 * Min-cost circulation LP containing the oriented tree:
 *   min sum c(u,v) f_{u,v}
 *   s.t. sum_v f_{u,v} - sum_v f_{v,u} = 0  for all u
 *        f_{u,v} >= 1 if (u,v) is in the oriented tree, else f_{u,v} >= 0.
 * Total unimodularity guarantees an integer optimum at any simplex vertex.
 */
export function buildMinCostCirculationLp(
  n: number,
  cost: number[][],
  oriented: OrientedArc[],
  constants: CirculationGlpkConstants,
): LP {
  const forced = new Set(oriented.map(({ u, v }) => `${u}-${v}`))
  const objectiveVars: { name: string, coef: number }[] = []
  const bounds: NonNullable<LP['bounds']> = []
  const subjectTo: LP['subjectTo'] = []

  for (let u = 0; u < n; u += 1) {
    const balanceVars: { name: string, coef: number }[] = []
    for (let v = 0; v < n; v += 1) {
      if (u === v) {
        continue
      }
      const name = flowVarName(u, v)
      objectiveVars.push({ name, coef: cost[u]![v]! })
      bounds.push({
        name,
        type: constants.GLP_LO,
        lb: forced.has(`${u}-${v}`) ? 1 : 0,
        ub: 0,
      })
      balanceVars.push({ name, coef: 1 })
      balanceVars.push({ name: flowVarName(v, u), coef: -1 })
    }
    subjectTo.push({
      name: `bal_${u}`,
      vars: balanceVars,
      bnds: { type: constants.GLP_FX, lb: 0, ub: 0 },
    })
  }

  return {
    name: 'min_cost_circulation',
    objective: { direction: constants.GLP_MIN, name: 'circulation_cost', vars: objectiveVars },
    subjectTo,
    bounds,
  }
}

/** Parse a GLPK circulation solution into total arcs, augmentation arcs, and integrity checks. */
export function extractCirculation(
  n: number,
  vars: Record<string, number>,
  oriented: OrientedArc[],
  cost: number[][],
  epsilon = 1e-6,
): CirculationSolution {
  const forced = new Set(oriented.map(({ u, v }) => `${u}-${v}`))
  let isIntegral = true
  const arcs: CirculationArc[] = []
  const augmentation: CirculationArc[] = []
  const net = new Array<number>(n).fill(0)

  for (const [name, raw] of Object.entries(vars)) {
    const parsed = parseFlowVarName(name)
    if (!parsed) {
      continue
    }
    const rounded = Math.round(raw)
    if (Math.abs(raw - rounded) > epsilon) {
      isIntegral = false
    }
    if (rounded > 0) {
      const arcCost = cost[parsed.u]![parsed.v]!
      arcs.push({ u: parsed.u, v: parsed.v, multiplicity: rounded, cost: arcCost })
      net[parsed.u]! += rounded
      net[parsed.v]! -= rounded

      const extra = rounded - (forced.has(`${parsed.u}-${parsed.v}`) ? 1 : 0)
      if (extra > 0) {
        augmentation.push({ u: parsed.u, v: parsed.v, multiplicity: extra, cost: arcCost })
      }
    }
  }

  const treeCost = oriented.reduce((sum, arc) => sum + arc.cost, 0)
  const augmentationCost = augmentation.reduce((sum, arc) => sum + arc.multiplicity * arc.cost, 0)
  const totalCost = arcs.reduce((sum, arc) => sum + arc.multiplicity * arc.cost, 0)
  const isBalanced = net.every(value => value === 0)

  return {
    arcs,
    augmentation,
    treeCost,
    augmentationCost,
    totalCost,
    isIntegral,
    isBalanced,
  }
}

/**
 * Hierholzer's algorithm on a connected, balanced directed multigraph.
 * Returns the vertex sequence [v_0, v_1, ..., v_m] with v_0 = v_m = start.
 */
export function directedEulerianCircuit(
  n: number,
  arcs: { u: number, v: number, multiplicity: number }[],
  start = 0,
): number[] {
  const outgoing: number[][] = Array.from({ length: n }, () => [])
  let totalArcs = 0
  for (const { u, v, multiplicity } of arcs) {
    for (let k = 0; k < multiplicity; k += 1) {
      outgoing[u]!.push(v)
      totalArcs += 1
    }
  }
  for (const list of outgoing) {
    list.sort((a, b) => b - a)
  }

  const stack = [start]
  const reversed: number[] = []
  while (stack.length > 0) {
    const current = stack[stack.length - 1]!
    const nextList = outgoing[current]!
    if (nextList.length > 0) {
      stack.push(nextList.pop()!)
    }
    else {
      reversed.push(stack.pop()!)
    }
  }

  const circuit = reversed.reverse()
  if (circuit.length !== totalArcs + 1) {
    throw new Error(`expected an Eulerian circuit of ${totalArcs} arcs, walked ${circuit.length - 1}`)
  }
  return circuit
}

/** Skip already-visited cities in an Eulerian circuit to obtain a valid ATSP tour. */
export function shortcutCircuit(circuit: number[], cost: number[][]): { order: number[], cost: number } {
  const seen = new Set<number>()
  const order: number[] = []
  for (const city of circuit) {
    if (!seen.has(city)) {
      seen.add(city)
      order.push(city)
    }
  }
  let total = 0
  for (let i = 0; i < order.length; i += 1) {
    total += cost[order[i]!]![order[(i + 1) % order.length]!]!
  }
  return { order, cost: total }
}

/** Theoretical (2*alpha + beta) guarantee relative to the Held-Karp LP optimum. */
export function theoreticalBound(
  alpha: number,
  treeCost: number,
  lpOpt: number,
): { beta: number, factor: number, bound: number } {
  const beta = treeCost / lpOpt
  const factor = 2 * alpha + beta
  return { beta, factor, bound: factor * lpOpt }
}

/** Build four spanning trees of differing thinness and cost on the same instance. */
export function buildCandidateTrees(
  n: number,
  cost: number[][],
  shadow: WeightedEdge[],
): CandidateTree[] {
  const shadowByCost: WeightedEdge[] = shadow.map(({ u, v }) => ({
    u,
    v,
    weight: Math.min(cost[u]![v]!, cost[v]![u]!),
  }))
  const allPairsByCost: WeightedEdge[] = []
  for (let u = 0; u < n; u += 1) {
    for (let v = u + 1; v < n; v += 1) {
      allPairsByCost.push({ u, v, weight: Math.min(cost[u]![v]!, cost[v]![u]!) })
    }
  }

  return [
    { id: 'hugs-shadow', name: 'Hugs the shadow', edges: spanningTreeByWeight(n, shadow, 'max') },
    { id: 'cheap-support', name: 'Cheapest in support', edges: spanningTreeByWeight(n, shadowByCost, 'min') },
    { id: 'defies-shadow', name: 'Defies the shadow', edges: spanningTreeByWeight(n, shadow, 'min') },
    { id: 'global-mst', name: 'Global MST', edges: spanningTreeByWeight(n, allPairsByCost, 'min') },
  ]
}

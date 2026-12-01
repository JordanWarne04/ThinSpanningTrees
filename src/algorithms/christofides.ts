/**
 * Christofides' 3/2-approximation for the symmetric, metric TSP.
 * Pure: no Vue, no DOM. Exact at every step for the small instances used here.
 */
import { edgesCost, kruskalMst, type Edge } from './mst.ts'

export interface ChristofidesResult {
  treeEdges: Edge[]
  treeCost: number
  oddVertices: number[]
  matchingEdges: Edge[]
  matchingCost: number
  tour: { order: number[], cost: number }
}

const MAX_CITIES = 14

/** Exact minimum-cost perfect matching on an even set of vertices (bitmask DP). */
export function minCostPerfectMatching(vertices: number[], cost: number[][]): Edge[] {
  const k = vertices.length
  if (k % 2 !== 0) {
    throw new RangeError(`perfect matching needs an even vertex count, got ${k}`)
  }
  if (k === 0) {
    return []
  }

  const size = 1 << k
  const best = new Float64Array(size).fill(Number.POSITIVE_INFINITY)
  const partner = new Int8Array(size).fill(-1)
  best[0] = 0

  for (let mask = 1; mask < size; mask += 1) {
    const first = 31 - Math.clz32(mask & -mask)
    if (!((mask >> first) & 1)) {
      continue
    }
    for (let j = first + 1; j < k; j += 1) {
      if (!((mask >> j) & 1)) {
        continue
      }
      const rest = mask ^ (1 << first) ^ (1 << j)
      const candidate = best[rest]! + cost[vertices[first]!]![vertices[j]!]!
      if (candidate < best[mask]!) {
        best[mask] = candidate
        partner[mask] = j
      }
    }
  }

  const matching: Edge[] = []
  let mask = size - 1
  while (mask !== 0) {
    const first = 31 - Math.clz32(mask & -mask)
    const j = partner[mask]!
    matching.push([vertices[first]!, vertices[j]!])
    mask ^= (1 << first) | (1 << j)
  }
  return matching
}

/** Closed walk using every edge of a connected even-degree multigraph (Hierholzer). */
function eulerianCircuit(n: number, edges: Edge[]): number[] {
  const adjacency: { to: number, id: number }[][] = Array.from({ length: n }, () => [])
  edges.forEach(([u, v], id) => {
    adjacency[u]!.push({ to: v, id })
    adjacency[v]!.push({ to: u, id })
  })

  const used = new Array<boolean>(edges.length).fill(false)
  const circuit: number[] = []
  const stack = [0]
  while (stack.length > 0) {
    const current = stack[stack.length - 1]!
    const list = adjacency[current]!
    while (list.length > 0 && used[list[list.length - 1]!.id]) {
      list.pop()
    }
    if (list.length === 0) {
      circuit.push(current)
      stack.pop()
    }
    else {
      const { to, id } = list.pop()!
      used[id] = true
      stack.push(to)
    }
  }
  return circuit
}

/**
 * The full recipe: spanning tree, matching on its odd-degree vertices,
 * Eulerian circuit, shortcut. Requires symmetric costs.
 */
export function christofides(cost: number[][]): ChristofidesResult {
  const n = cost.length
  if (n < 3 || n > MAX_CITIES) {
    throw new RangeError(`christofides handles 3 to ${MAX_CITIES} cities, got ${n}`)
  }
  for (let u = 0; u < n; u += 1) {
    for (let v = u + 1; v < n; v += 1) {
      if (cost[u]![v] !== cost[v]![u]) {
        throw new RangeError('christofides requires symmetric costs')
      }
    }
  }

  const treeEdges = kruskalMst(cost)

  const degree = new Array<number>(n).fill(0)
  for (const [u, v] of treeEdges) {
    degree[u]! += 1
    degree[v]! += 1
  }
  const oddVertices = degree.flatMap((d, i) => (d % 2 === 1 ? [i] : []))

  const matchingEdges = minCostPerfectMatching(oddVertices, cost)

  const circuit = eulerianCircuit(n, [...treeEdges, ...matchingEdges])
  const seen = new Array<boolean>(n).fill(false)
  const order: number[] = []
  for (const vertex of circuit) {
    if (!seen[vertex]) {
      seen[vertex] = true
      order.push(vertex)
    }
  }
  let tourCost = 0
  for (let i = 0; i < order.length; i += 1) {
    tourCost += cost[order[i]!]![order[(i + 1) % order.length]!]!
  }

  return {
    treeEdges,
    treeCost: edgesCost(treeEdges, cost),
    oddVertices,
    matchingEdges,
    matchingCost: edgesCost(matchingEdges, cost),
    tour: { order, cost: tourCost },
  }
}

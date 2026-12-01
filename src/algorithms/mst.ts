/** Minimum spanning tree via Kruskal's algorithm. Pure: no Vue, no DOM. */

export type Edge = [number, number]

/** Union-find with path compression, enough for the small instances used here. */
class DisjointSets {
  private readonly parent: number[]

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i)
  }

  find(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]!]!
      x = this.parent[x]!
    }
    return x
  }

  union(a: number, b: number): boolean {
    const rootA = this.find(a)
    const rootB = this.find(b)
    if (rootA === rootB) {
      return false
    }
    this.parent[rootA] = rootB
    return true
  }
}

/** Minimum spanning tree of a complete graph given by a symmetric cost matrix. */
export function kruskalMst(cost: number[][]): Edge[] {
  const n = cost.length
  if (n < 2) {
    throw new RangeError(`a spanning tree needs at least 2 vertices, got ${n}`)
  }

  const edges: Edge[] = []
  for (let u = 0; u < n; u += 1) {
    for (let v = u + 1; v < n; v += 1) {
      edges.push([u, v])
    }
  }
  edges.sort((a, b) => cost[a[0]]![a[1]]! - cost[b[0]]![b[1]]!)

  const sets = new DisjointSets(n)
  const tree: Edge[] = []
  for (const [u, v] of edges) {
    if (sets.union(u, v)) {
      tree.push([u, v])
      if (tree.length === n - 1) {
        break
      }
    }
  }
  return tree
}

export function edgesCost(edges: Edge[], cost: number[][]): number {
  return edges.reduce((sum, [u, v]) => sum + cost[u]![v]!, 0)
}

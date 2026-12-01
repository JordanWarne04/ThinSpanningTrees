import { describe, expect, it } from 'vitest'
import {
  cutMass,
  evaluateCut,
  isSpanningTree,
  spanningTreeByWeight,
  symmetrizedShadow,
  thinness,
  worstCut,
  type WeightedEdge,
} from '@/algorithms/thinness'
import { RING_EDGES, RING_POINTS, RING_TREES } from '@/chapters/thinness/ringGraph'

/** K4 with unit weights. */
const K4: WeightedEdge[] = [
  { u: 0, v: 1, weight: 1 },
  { u: 0, v: 2, weight: 1 },
  { u: 0, v: 3, weight: 1 },
  { u: 1, v: 2, weight: 1 },
  { u: 1, v: 3, weight: 1 },
  { u: 2, v: 3, weight: 1 },
]
const PATH_TREE: [number, number][] = [[0, 1], [1, 2], [2, 3]]

describe('cut evaluation', () => {
  it('counts crossings and mass for a chosen cut', () => {
    // S = {0, 2}: the path crosses with all three edges, K4 with four.
    const inS = [true, false, true, false]
    expect(cutMass(K4, inS)).toBe(4)
    expect(evaluateCut(PATH_TREE, K4, inS)).toEqual({ treeCrossings: 3, mass: 4, ratio: 0.75 })
  })

  it('rejects empty and full selections', () => {
    expect(() => evaluateCut(PATH_TREE, K4, [false, false, false, false])).toThrow(RangeError)
    expect(() => evaluateCut(PATH_TREE, K4, [true, true, true, true])).toThrow(RangeError)
  })
})

describe('worstCut', () => {
  it('finds the maximum ratio cut of the path in K4 by enumeration', () => {
    const worst = worstCut(PATH_TREE, K4, 4)
    expect(worst.ratio).toBe(0.75)
    expect(worst.treeCrossings).toBe(3)
    expect(worst.mass).toBe(4)
    // Vertex 0 stays outside S, so the witness is {1, 3}.
    expect(worst.inS).toEqual([false, true, false, true])
    expect(thinness(PATH_TREE, K4, 4)).toBe(0.75)
  })
})

describe('spanning tree helpers', () => {
  it('validates spanning trees', () => {
    expect(isSpanningTree(4, PATH_TREE)).toBe(true)
    expect(isSpanningTree(4, [[0, 1], [1, 2], [0, 2]])).toBe(false)
    expect(isSpanningTree(4, [[0, 1], [1, 2]])).toBe(false)
  })

  it('builds heaviest and lightest spanning trees', () => {
    const edges: WeightedEdge[] = [
      { u: 0, v: 1, weight: 5 },
      { u: 1, v: 2, weight: 1 },
      { u: 2, v: 3, weight: 5 },
      { u: 3, v: 0, weight: 4 },
    ]
    const heavy = spanningTreeByWeight(4, edges, 'max')
    const light = spanningTreeByWeight(4, edges, 'min')
    const weightOf = (tree: [number, number][]) => tree.reduce((sum, [u, v]) => {
      const edge = edges.find(e => (e.u === u && e.v === v) || (e.u === v && e.v === u))!
      return sum + edge.weight
    }, 0)
    expect(weightOf(heavy)).toBe(14)
    expect(weightOf(light)).toBe(10)
    expect(() => spanningTreeByWeight(4, edges.slice(0, 2), 'max')).toThrow(RangeError)
  })
})

describe('symmetrizedShadow', () => {
  it('folds directed arcs into undirected weights and drops zeros', () => {
    const edges = symmetrizedShadow([
      { u: 0, v: 1, value: 0.5 },
      { u: 1, v: 0, value: 0.5 },
      { u: 1, v: 2, value: 1 },
      { u: 2, v: 0, value: 0 },
    ])
    expect(edges).toEqual([
      { u: 0, v: 1, weight: 1 },
      { u: 1, v: 2, weight: 1 },
    ])
  })
})

describe('ring graph presets', () => {
  it('provides valid spanning trees inside the graph', () => {
    const edgeKeys = new Set(RING_EDGES.map(({ u, v }) => (u < v ? `${u}-${v}` : `${v}-${u}`)))
    for (const tree of RING_TREES) {
      expect(isSpanningTree(RING_POINTS.length, tree.edges)).toBe(true)
      for (const [u, v] of tree.edges) {
        expect(edgeKeys.has(u < v ? `${u}-${v}` : `${v}-${u}`)).toBe(true)
      }
    }
  })

  it('assigns every preset tree a finite, distinct computed thinness', () => {
    const values = RING_TREES.map(tree => thinness(tree.edges, RING_EDGES, RING_POINTS.length))
    for (const value of values) {
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(1 / RING_EDGES.length)
    }
    expect(new Set(values.map(v => v.toFixed(4))).size).toBe(RING_TREES.length)
    expect(values[0]).toBeCloseTo(4 / 6, 5)
    expect(values[1]).toBeCloseTo(7 / 8, 5)
    expect(values[2]).toBeCloseTo(1, 5)
  })
})

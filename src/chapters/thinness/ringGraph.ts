/**
 * Fixed 8-vertex 4-regular graph (outer ring plus skip-one chords) for the
 * unweighted cut explorer, with three spanning trees of distinct thinness:
 *   - Balanced zigzag: 4/6 = 0.67
 *   - Outer path:      7/8 = 0.88 (every single-city cut is <= 0.50, yet a multi-city cut hits 0.88)
 *   - Clustered hub:   4/4 = 1.00 (saturates all four edges incident to A)
 * Pure data, importable by tests; validity and distinct thinness are asserted
 * in tests/thinness.test.ts.
 */
import type { Point } from '@/algorithms/instance'
import type { Edge } from '@/algorithms/mst'
import type { WeightedEdge } from '@/algorithms/thinness'

const N = 8

/** Eight cities arranged evenly around a circle in unit coordinates. */
export const RING_POINTS: Point[] = Array.from({ length: N }, (_, i) => {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / N
  return {
    x: 0.5 + 0.39 * Math.cos(angle),
    y: 0.5 + 0.39 * Math.sin(angle),
  }
})

/** Every vertex has degree 4: its two ring neighbours and two skip-one chords. */
export const RING_EDGES: WeightedEdge[] = Array.from({ length: N }, (_, i) => [
  { u: i, v: (i + 1) % N, weight: 1 },
  { u: i, v: (i + 2) % N, weight: 1 },
]).flat()

export const RING_TREES: { name: string, edges: Edge[] }[] = [
  {
    name: 'Balanced zigzag',
    edges: [[0, 2], [2, 4], [4, 6], [6, 7], [7, 5], [5, 3], [3, 1]],
  },
  {
    name: 'Outer path',
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
  },
  {
    name: 'Clustered hub',
    edges: [[0, 1], [0, 2], [0, 6], [0, 7], [2, 3], [2, 4], [4, 5]],
  },
]

/** Start with a 3-city region so the cut and crossings are immediately visible. */
export const RING_INITIAL_SELECTION = [1, 2, 3]

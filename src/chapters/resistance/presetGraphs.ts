/**
 * Preset undirected graphs for the effective-resistance and Wilson-sampling
 * experiments. Pure data; connectivity and Foster sums are verified in tests.
 */
import type { Point } from '@/algorithms/instance'
import type { WeightedEdge } from '@/algorithms/thinness'
import { RING_EDGES, RING_POINTS } from '@/chapters/thinness/ringGraph'

export interface ResistancePreset {
  id: string
  name: string
  points: Point[]
  edges: WeightedEdge[]
  /** Index of the edge selected initially so the contrast is visible right away. */
  initialEdgeIndex: number
}

/**
 * Eight vertices: a dense K4 on the left (A-D), a single bridge (D-E), and a
 * 4-cycle with one chord on the right (E-H). At unit conductances:
 *   - Bridge (D-E):          q = 1.00
 *   - Right outer edges:     q = 0.625
 *   - K4 edges & right chord: q = 0.50
 */
const BARBELL_POINTS: Point[] = [
  { x: 0.11, y: 0.24 }, // A (0)
  { x: 0.11, y: 0.76 }, // B (1)
  { x: 0.28, y: 0.18 }, // C (2)
  { x: 0.36, y: 0.50 }, // D (3) - left bridgehead
  { x: 0.64, y: 0.50 }, // E (4) - right bridgehead
  { x: 0.78, y: 0.18 }, // F (5)
  { x: 0.90, y: 0.50 }, // G (6)
  { x: 0.78, y: 0.82 }, // H (7)
]

const BARBELL_EDGES: WeightedEdge[] = [
  // Left K4
  { u: 0, v: 1, weight: 1 },
  { u: 0, v: 2, weight: 1 },
  { u: 0, v: 3, weight: 1 },
  { u: 1, v: 2, weight: 1 },
  { u: 1, v: 3, weight: 1 },
  { u: 2, v: 3, weight: 1 },
  // Bridge
  { u: 3, v: 4, weight: 1 },
  // Right diamond (4-cycle + chord F-H)
  { u: 4, v: 5, weight: 1 },
  { u: 5, v: 6, weight: 1 },
  { u: 6, v: 7, weight: 1 },
  { u: 7, v: 4, weight: 1 },
  { u: 5, v: 7, weight: 1 },
]

const GRID_POINTS: Point[] = [
  { x: 0.14, y: 0.28 }, // A (0)
  { x: 0.38, y: 0.28 }, // B (1)
  { x: 0.62, y: 0.28 }, // C (2)
  { x: 0.86, y: 0.28 }, // D (3)
  { x: 0.14, y: 0.72 }, // E (4)
  { x: 0.38, y: 0.72 }, // F (5)
  { x: 0.62, y: 0.72 }, // G (6)
  { x: 0.86, y: 0.72 }, // H (7)
]

const GRID_EDGES: WeightedEdge[] = [
  // Top row
  { u: 0, v: 1, weight: 1 },
  { u: 1, v: 2, weight: 1 },
  { u: 2, v: 3, weight: 1 },
  // Bottom row
  { u: 4, v: 5, weight: 1 },
  { u: 5, v: 6, weight: 1 },
  { u: 6, v: 7, weight: 1 },
  // Vertical rungs
  { u: 0, v: 4, weight: 1 },
  { u: 1, v: 5, weight: 1 },
  { u: 2, v: 6, weight: 1 },
  { u: 3, v: 7, weight: 1 },
]

const K6_POINTS: Point[] = Array.from({ length: 6 }, (_, i) => {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / 6
  return {
    x: 0.5 + 0.36 * Math.cos(angle),
    y: 0.5 + 0.38 * Math.sin(angle),
  }
})

const K6_EDGES: WeightedEdge[] = []
for (let u = 0; u < 6; u += 1) {
  for (let v = u + 1; v < 6; v += 1) {
    K6_EDGES.push({ u, v, weight: 1 })
  }
}

export const RESISTANCE_PRESETS: ResistancePreset[] = [
  {
    id: 'barbell',
    name: 'Bridge and clusters',
    points: BARBELL_POINTS,
    edges: BARBELL_EDGES,
    initialEdgeIndex: 6, // Bridge D-E
  },
  {
    id: 'grid',
    name: '2x4 grid',
    points: GRID_POINTS,
    edges: GRID_EDGES,
    initialEdgeIndex: 1, // Top middle B-C
  },
  {
    id: 'ring-chords',
    name: 'Ring with chords',
    points: RING_POINTS,
    edges: RING_EDGES.map(e => ({ ...e })),
    initialEdgeIndex: 0,
  },
  {
    id: 'k6',
    name: 'Complete K6',
    points: K6_POINTS,
    edges: K6_EDGES,
    initialEdgeIndex: 0,
  },
]

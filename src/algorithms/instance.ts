/** Random ATSP instances with geometric, asymmetric costs. Pure: no Vue, no DOM. */
import { mulberry32 } from './random.ts'

export interface Point {
  x: number
  y: number
}

export interface AtspInstance {
  n: number
  /** Positions in the unit square, for drawing. */
  points: Point[]
  /** Elevation in [0, 1] per city; climbing costs extra. */
  elevation: number[]
  /** cost[u][v] > 0 for u ≠ v; diagonal is 0. Generally cost[u][v] ≠ cost[v][u]. */
  cost: number[][]
}

const MARGIN = 0.08
const MIN_DISTANCE = 0.26
/** Default extra cost factor per unit of climb; the source of asymmetry. */
const CLIMB_PENALTY = 1.1

/** Rounded Euclidean costs between points, scaled to readable integers. */
export function euclideanCosts(points: Point[]): number[][] {
  return points.map((from, u) => points.map((to, v) => {
    if (u === v) {
      return 0
    }
    return Math.max(1, Math.round(100 * Math.hypot(from.x - to.x, from.y - to.y)))
  }))
}

/** Shortest-path metric closure (Floyd-Warshall), ensuring the directed triangle inequality. */
export function metricClosure(cost: number[][]): number[][] {
  const n = cost.length
  const dist = cost.map(row => [...row])
  for (let k = 0; k < n; k += 1) {
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const via = dist[i]![k]! + dist[k]![j]!
        if (via < dist[i]![j]!) {
          dist[i]![j] = via
        }
      }
    }
  }
  return dist
}

/** Check non-negativity, zero diagonal, and the directed triangle inequality. */
export function isMetric(cost: number[][], epsilon = 1e-9): boolean {
  const n = cost.length
  for (let u = 0; u < n; u += 1) {
    if (cost[u]![u] !== 0) {
      return false
    }
    for (let v = 0; v < n; v += 1) {
      if (cost[u]![v]! < -epsilon) {
        return false
      }
      for (let w = 0; w < n; w += 1) {
        if (cost[u]![w]! > cost[u]![v]! + cost[v]![w]! + epsilon) {
          return false
        }
      }
    }
  }
  return true
}

/**
 * Generate a deterministic instance: cities scattered in the unit square,
 * cost = Euclidean distance, surcharged when the destination lies uphill.
 * A climb penalty of 0 yields a symmetric instance.
 */
export function generateInstance(
  n: number,
  seed: number,
  options?: { climbPenalty?: number },
): AtspInstance {
  if (!Number.isInteger(n) || n < 3 || n > 16) {
    throw new RangeError(`instance size must be an integer in [3, 16], got ${n}`)
  }
  const random = mulberry32(seed)

  const points: Point[] = []
  let minDistance = MIN_DISTANCE
  let attempts = 0
  while (points.length < n) {
    const candidate = {
      x: MARGIN + random() * (1 - 2 * MARGIN),
      y: MARGIN + random() * (1 - 2 * MARGIN),
    }
    const tooClose = points.some(p => Math.hypot(p.x - candidate.x, p.y - candidate.y) < minDistance)
    if (!tooClose) {
      points.push(candidate)
    }
    attempts += 1
    if (attempts > 200) {
      // Relax the spacing requirement rather than looping forever.
      minDistance *= 0.8
      attempts = 0
    }
  }

  const elevation = Array.from({ length: n }, () => random())

  const climbPenalty = options?.climbPenalty ?? CLIMB_PENALTY
  const cost = points.map((from, u) => points.map((to, v) => {
    if (u === v) {
      return 0
    }
    const distance = Math.hypot(from.x - to.x, from.y - to.y)
    const climb = Math.max(0, elevation[v]! - elevation[u]!)
    return Math.max(1, Math.round(100 * distance * (1 + climbPenalty * climb)))
  }))

  return { n, points, elevation, cost }
}

/** Exact optimal tour by branch and bound, for small instances only. Pure: no Vue, no DOM. */

const MAX_EXACT_CITIES = 11

export interface Tour {
  /** Visiting order, starting at city 0; length n. */
  order: number[]
  cost: number
}

/** Optimal ATSP tour. Fast up to ~11 cities; guarded beyond that. */
export function optimalTour(cost: number[][]): Tour {
  const n = cost.length
  if (n < 3 || n > MAX_EXACT_CITIES) {
    throw new RangeError(`exact search handles 3 to ${MAX_EXACT_CITIES} cities, got ${n}`)
  }

  const order = [0]
  const used = Array.from({ length: n }, (_, i) => i === 0)
  let best: Tour = { order: [], cost: Number.POSITIVE_INFINITY }

  const walk = (last: number, partial: number): void => {
    if (partial >= best.cost) {
      return
    }
    if (order.length === n) {
      const total = partial + cost[last]![0]!
      if (total < best.cost) {
        best = { order: [...order], cost: total }
      }
      return
    }
    for (let next = 1; next < n; next += 1) {
      if (!used[next]) {
        used[next] = true
        order.push(next)
        walk(next, partial + cost[last]![next]!)
        order.pop()
        used[next] = false
      }
    }
  }

  walk(0, 0)
  return best
}

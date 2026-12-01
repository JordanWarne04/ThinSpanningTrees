/**
 * Closed-form operation counts for exact ATSP algorithms.
 * Pure functions: no Vue, no DOM.
 */

/**
 * Simple arithmetic operations per second assumed for a current
 * high-end desktop CPU using all of its cores (order of magnitude).
 */
export const OPS_PER_SECOND = 1e10

/** Largest city count whose (n - 1)! still fits in a double. */
export const MAX_CITIES = 171

function assertCityCount(n: number): void {
  if (!Number.isInteger(n) || n < 2 || n > MAX_CITIES) {
    throw new RangeError(`city count must be an integer in [2, ${MAX_CITIES}], got ${n}`)
  }
}

/** Number of distinct directed tours once a home city is fixed: (n - 1)!. */
export function tourCount(n: number): number {
  assertCityCount(n)
  let count = 1
  for (let k = 2; k < n; k += 1) {
    count *= k
  }
  return count
}

/** Brute force: evaluate every tour, each costing n additions. */
export function bruteForceOperations(n: number): number {
  return tourCount(n) * n
}

/** Held–Karp dynamic programming: Θ(n² · 2ⁿ) operations. */
export function heldKarpOperations(n: number): number {
  assertCityCount(n)
  return n * n * 2 ** n
}

/** Wall-clock estimate for a given operation count. */
export function estimatedSeconds(operations: number, opsPerSecond: number = OPS_PER_SECOND): number {
  if (!(operations >= 0) || !(opsPerSecond > 0)) {
    throw new RangeError('operations must be non-negative and opsPerSecond positive')
  }
  return operations / opsPerSecond
}

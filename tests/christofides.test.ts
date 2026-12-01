import { describe, expect, it } from 'vitest'
import { christofides, minCostPerfectMatching } from '@/algorithms/christofides'
import { optimalTour } from '@/algorithms/exactTour'
import { euclideanCosts, generateInstance } from '@/algorithms/instance'
import { edgesCost, kruskalMst } from '@/algorithms/mst'

describe('kruskalMst', () => {
  it('finds the minimum spanning tree of a known graph', () => {
    // Square with cheap sides and expensive diagonals; one side pricier.
    const cost = [
      [0, 1, 5, 2],
      [1, 0, 2, 6],
      [5, 2, 0, 9],
      [2, 6, 9, 0],
    ]
    const tree = kruskalMst(cost)
    expect(tree).toHaveLength(3)
    expect(edgesCost(tree, cost)).toBe(5)
  })
})

describe('minCostPerfectMatching', () => {
  it('pairs vertices at minimum total cost', () => {
    const cost = [
      [0, 10, 1, 10],
      [10, 0, 10, 1],
      [1, 10, 0, 10],
      [10, 1, 10, 0],
    ]
    const matching = minCostPerfectMatching([0, 1, 2, 3], cost)
    expect(matching).toHaveLength(2)
    expect(edgesCost(matching, cost)).toBe(2)
  })

  it('rejects odd vertex sets', () => {
    expect(() => minCostPerfectMatching([0, 1, 2], [[0]])).toThrow(RangeError)
  })
})

describe('christofides', () => {
  const points = generateInstance(9, 7, { climbPenalty: 0 }).points
  const cost = euclideanCosts(points)

  it('produces a valid tour within the 3/2 guarantee', () => {
    const result = christofides(cost)

    expect([...result.tour.order].sort((a, b) => a - b))
      .toEqual(Array.from({ length: 9 }, (_, i) => i))
    expect(result.oddVertices.length % 2).toBe(0)
    expect(result.treeCost).toBeLessThanOrEqual(result.tour.cost)

    const best = optimalTour(cost)
    expect(result.tour.cost).toBeGreaterThanOrEqual(best.cost)
    expect(result.tour.cost).toBeLessThanOrEqual(1.5 * best.cost)
  })

  it('rejects asymmetric costs', () => {
    const asymmetric = generateInstance(6, 1).cost
    expect(() => christofides(asymmetric)).toThrow(/symmetric/)
  })
})

describe('symmetric instances', () => {
  it('drops the climb surcharge when the penalty is zero', () => {
    const { cost, n } = generateInstance(8, 37, { climbPenalty: 0 })
    for (let u = 0; u < n; u += 1) {
      for (let v = u + 1; v < n; v += 1) {
        expect(cost[u]![v]).toBe(cost[v]![u])
      }
    }
  })
})

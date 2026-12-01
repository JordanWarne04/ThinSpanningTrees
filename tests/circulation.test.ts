import { describe, expect, it } from 'vitest'
import {
  buildCandidateTrees,
  buildMinCostCirculationLp,
  degreeImbalances,
  directedEulerianCircuit,
  extractCirculation,
  orientTreeCheapest,
  shortcutCircuit,
  theoreticalBound,
} from '@/algorithms/circulation'
import { optimalTour } from '@/algorithms/exactTour'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, isMetric, metricClosure } from '@/algorithms/instance'
import { isSpanningTree, symmetrizedShadow, thinness } from '@/algorithms/thinness'

describe('metric closure and metricity', () => {
  it('repairs triangle inequality violations while preserving seed 37 LP and OPT', () => {
    const raw = generateInstance(8, 37)
    expect(isMetric(raw.cost)).toBe(false)

    const closed = metricClosure(raw.cost)
    expect(isMetric(closed)).toBe(true)
    expect(optimalTour(closed).cost).toBe(334)

    // Still genuinely asymmetric after closure.
    const hasAsymmetry = closed.some((row, u) =>
      row.some((value, v) => u !== v && value !== closed[v]![u]))
    expect(hasAsymmetry).toBe(true)
  })
})

describe('orientation and degree imbalances', () => {
  it('picks the cheaper direction for every edge and has zero net imbalance', () => {
    const cost = [
      [0, 10, 4],
      [3, 0, 8],
      [9, 2, 0],
    ]
    const oriented = orientTreeCheapest([[0, 1], [1, 2]], cost)
    expect(oriented).toEqual([
      { u: 1, v: 0, cost: 3 },
      { u: 2, v: 1, cost: 2 },
    ])

    const imbalances = degreeImbalances(3, oriented)
    expect(imbalances.map(b => b.balance)).toEqual([-1, 0, 1])
    expect(imbalances.reduce((sum, b) => sum + b.balance, 0)).toBe(0)
  })
})

describe('full thin-tree rounding pipeline with GLPK (node build)', () => {
  it('satisfies feasibility, integrality, Eulerian walk, shortcutting, and (2a + b) bound on all candidate trees', async () => {
    const { default: GLPK } = await import('glpk.js/node')
    const glpk = await Promise.resolve(GLPK())

    const raw = generateInstance(8, 37)
    const cost = metricClosure(raw.cost)
    expect(isMetric(cost)).toBe(true)

    const hkOutcome = await Promise.resolve(
      glpk.solve(buildHeldKarpLp(cost, glpk), { msglev: glpk.GLP_MSG_OFF }),
    )
    expect(hkOutcome.result.status).toBe(glpk.GLP_OPT)
    const lpOpt = hkOutcome.result.z
    expect(lpOpt).toBeCloseTo(330.5, 5)

    const exactOpt = optimalTour(cost).cost
    const shadow = symmetrizedShadow(extractArcs(hkOutcome.result.vars))
    const candidates = buildCandidateTrees(raw.n, cost, shadow)
    expect(candidates).toHaveLength(4)

    for (const candidate of candidates) {
      expect(isSpanningTree(raw.n, candidate.edges)).toBe(true)
      const alpha = thinness(candidate.edges, shadow, raw.n)
      const oriented = orientTreeCheapest(candidate.edges, cost)

      // Circulation LP solved by GLPK.
      const circLp = buildMinCostCirculationLp(raw.n, cost, oriented, glpk)
      const circOutcome = await Promise.resolve(
        glpk.solve(circLp, { msglev: glpk.GLP_MSG_OFF }),
      )
      expect(circOutcome.result.status).toBe(glpk.GLP_OPT)

      const circ = extractCirculation(raw.n, circOutcome.result.vars, oriented, cost)
      expect(circ.isIntegral).toBe(true)
      expect(circ.isBalanced).toBe(true)
      expect(circ.totalCost).toBe(circ.treeCost + circ.augmentationCost)

      // Every oriented tree arc is present with multiplicity >= 1.
      for (const treeArc of oriented) {
        const match = circ.arcs.find(a => a.u === treeArc.u && a.v === treeArc.v)
        expect(match?.multiplicity ?? 0).toBeGreaterThanOrEqual(1)
      }

      // Hoffman's circulation bound: augmentation <= 2 * alpha * LP, total <= (2*alpha + beta) * LP.
      const { bound } = theoreticalBound(alpha, circ.treeCost, lpOpt)
      expect(circ.augmentationCost).toBeLessThanOrEqual(2 * alpha * lpOpt + 1e-6)
      expect(circ.totalCost).toBeLessThanOrEqual(bound + 1e-6)

      // Directed Eulerian traversal uses every arc with exact multiplicity.
      const circuit = directedEulerianCircuit(raw.n, circ.arcs, 0)
      expect(circuit[0]).toBe(0)
      expect(circuit[circuit.length - 1]).toBe(0)
      const expectedEdgeCount = circ.arcs.reduce((sum, a) => sum + a.multiplicity, 0)
      expect(circuit).toHaveLength(expectedEdgeCount + 1)

      // Shortcutting yields a valid Hamiltonian tour with cost <= circulation cost <= bound.
      const tour = shortcutCircuit(circuit, cost)
      expect(tour.order).toHaveLength(raw.n)
      expect([...tour.order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
      expect(tour.cost).toBeLessThanOrEqual(circ.totalCost)
      expect(tour.cost).toBeGreaterThanOrEqual(exactOpt)
      expect(tour.cost).toBeLessThanOrEqual(bound + 1e-6)
    }
  })
})

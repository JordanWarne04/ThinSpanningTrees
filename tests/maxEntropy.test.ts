import { describe, expect, it } from 'vitest'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure } from '@/algorithms/instance'
import {
  distributionEntropy,
  fitMaxEntropyMarginals,
  logPartitionFunction,
  scaleShadowToTreePolytope,
  type TargetEdge,
} from '@/algorithms/maxEntropy'
import { symmetrizedShadow } from '@/algorithms/thinness'

describe('logPartitionFunction and distributionEntropy', () => {
  it('matches exact spanning-tree counts and uniform entropy on K4 and diamond', () => {
    // K4 has 4^(4-2) = 16 spanning trees (Cayley's formula).
    const k4 = []
    for (let u = 0; u < 4; u += 1) {
      for (let v = u + 1; v < 4; v += 1) {
        k4.push({ u, v, weight: 1 })
      }
    }
    expect(Math.exp(logPartitionFunction(4, k4))).toBeCloseTo(16, 8)
    expect(distributionEntropy(4, k4)).toBeCloseTo(Math.log(16), 8)

    // 4-vertex diamond (4-cycle + 1 chord) has 8 spanning trees.
    const diamond = [
      { u: 0, v: 1, weight: 1 },
      { u: 1, v: 2, weight: 1 },
      { u: 2, v: 3, weight: 1 },
      { u: 3, v: 0, weight: 1 },
      { u: 1, v: 3, weight: 1 },
    ]
    expect(Math.exp(logPartitionFunction(4, diamond))).toBeCloseTo(8, 8)
    expect(distributionEntropy(4, diamond)).toBeCloseTo(Math.log(8), 8)
  })
})

describe('fitMaxEntropyMarginals', () => {
  it('fits non-uniform target marginals on a diamond and decreases dual objective monotonically', () => {
    // Valid interior target on diamond: outer edges 0.70, 0.70, 0.65, 0.65; chord 0.30 (sum = 3.00).
    const targets: TargetEdge[] = [
      { u: 0, v: 1, target: 0.70 },
      { u: 1, v: 2, target: 0.70 },
      { u: 2, v: 3, target: 0.65 },
      { u: 3, v: 0, target: 0.65 },
      { u: 1, v: 3, target: 0.30 },
    ]
    const result = fitMaxEntropyMarginals(4, targets)
    expect(result.converged).toBe(true)
    expect(result.maxError).toBeLessThan(1e-6)

    for (let i = 1; i < result.steps.length; i += 1) {
      expect(result.steps[i]!.dualObjective).toBeLessThanOrEqual(result.steps[i - 1]!.dualObjective + 1e-10)
    }
    // At the optimum, dual objective equals Shannon entropy.
    const last = result.steps[result.steps.length - 1]!
    expect(last.dualObjective).toBeCloseTo(last.entropy, 5)
  })

  it('rejects target marginals whose sum is not n - 1', () => {
    const bad: TargetEdge[] = [
      { u: 0, v: 1, target: 1 },
      { u: 1, v: 2, target: 1 },
      { u: 0, v: 2, target: 1 },
    ]
    expect(() => fitMaxEntropyMarginals(3, bad)).toThrow(RangeError)
  })

  it('fits the scaled Held-Karp shadow p = (1 - 1/n) z on our 8-city ATSP instance', async () => {
    const { default: GLPK } = await import('glpk.js/node')
    const glpk = await Promise.resolve(GLPK())

    const raw = generateInstance(8, 37)
    const cost = metricClosure(raw.cost)
    const hk = await Promise.resolve(
      glpk.solve(buildHeldKarpLp(cost, glpk), { msglev: glpk.GLP_MSG_OFF }),
    )
    const shadow = symmetrizedShadow(extractArcs(hk.result.vars))
    expect(shadow.reduce((s, e) => s + e.weight, 0)).toBeCloseTo(8, 6)

    const targets = scaleShadowToTreePolytope(raw.n, shadow)
    expect(targets.reduce((s, e) => s + e.target, 0)).toBeCloseTo(7, 6)

    const result = fitMaxEntropyMarginals(raw.n, targets)
    expect(result.converged).toBe(true)
    expect(result.maxError).toBeLessThan(1e-6)
    for (const edge of result.finalEdges) {
      expect(edge.probability).toBeCloseTo(edge.target, 5)
    }

    // Multiplicative odds-ratio scaling and a randomised starting point reach the same unique optimum.
    const mult = fitMaxEntropyMarginals(raw.n, targets, { method: 'multiplicative', stepSize: 0.6, initSeed: 7 })
    expect(mult.converged).toBe(true)
    expect(mult.maxError).toBeLessThan(1e-6)
    expect(mult.entropy).toBeCloseTo(result.entropy, 5)
    for (let i = 0; i < result.finalEdges.length; i += 1) {
      expect(mult.finalEdges[i]!.weight).toBeCloseTo(result.finalEdges[i]!.weight, 3)
    }
  })
})

import { describe, expect, it } from 'vitest'
import {
  allCutRatios,
  bfsSpanningTree,
  chernoffUpperBound,
  conditionalMarginals,
  evaluateCutConcentration,
  kargerContractionTrace,
  sampleRandomMstDistribution,
  sampleThinnessDistribution,
} from '@/algorithms/concentration'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure } from '@/algorithms/instance'
import { fitMaxEntropyMarginals, scaleShadowToTreePolytope } from '@/algorithms/maxEntropy'
import { isSpanningTree, spanningTreeByWeight, symmetrizedShadow, thinness } from '@/algorithms/thinness'

const DIAMOND = [
  { u: 0, v: 1, weight: 1 }, // AB
  { u: 1, v: 2, weight: 1 }, // BC
  { u: 2, v: 3, weight: 1 }, // CD
  { u: 3, v: 0, weight: 1 }, // DA
  { u: 1, v: 3, weight: 1 }, // BD (diagonal)
]

describe('conditionalMarginals (Rayleigh negative dependence)', () => {
  it('reduces or preserves every other edge probability when conditioning on an edge', () => {
    for (let forced = 0; forced < DIAMOND.length; forced += 1) {
      const cond = conditionalMarginals(4, DIAMOND, forced)
      // Sum of conditional probabilities must still equal n - 1 = 3.
      const condSum = cond.reduce((s, e) => s + e.conditional, 0)
      expect(condSum).toBeCloseTo(3, 8)

      for (const entry of cond) {
        if (entry.isConditioned) {
          expect(entry.conditional).toBe(1)
        }
        else {
          expect(entry.delta).toBeLessThanOrEqual(1e-10)
          expect(entry.covariance).toBeLessThanOrEqual(1e-10)
        }
      }
    }

    // Conditioning on diagonal B-D (index 4): each outer pair (AB, AD) and (BC, CD) becomes
    // two parallel edges, so every outer edge has conditional probability 1/2 (down from 5/8).
    const onDiag = conditionalMarginals(4, DIAMOND, 4)
    for (let i = 0; i < 4; i += 1) {
      expect(onDiag[i]!.unconditional).toBeCloseTo(5 / 8, 8)
      expect(onDiag[i]!.conditional).toBeCloseTo(0.5, 8)
      expect(onDiag[i]!.delta).toBeCloseTo(-0.125, 8)
    }
  })
})

describe('evaluateCutConcentration', () => {
  it('shows strictly smaller cut-crossing variance than independent Bernoulli coin flips', () => {
    // Cut S = {0, 1} on diamond crosses BC, DA, BD.
    const res = evaluateCutConcentration(4, DIAMOND, DIAMOND, [true, true, false, false], 2000, 11)
    expect(res.expectedCrossings).toBeCloseTo(1.75, 6)
    expect(res.empiricalMean).toBeCloseTo(1.75, 1)
    // Negative dependence shrinks variance relative to independent Bernoulli trials.
    expect(res.empiricalVariance).toBeLessThan(res.independentVariance)
    // Spanning trees must cross every proper cut at least once: P(0 crossings) = 0.
    expect(res.distribution[0]!.treeProb).toBe(0)
    expect(res.distribution[0]!.independentProb).toBeGreaterThan(0.05)
  })
})

describe('sampleThinnessDistribution on the 8-city ATSP shadow', () => {
  it('produces valid spanning trees and max-entropy improves mean thinness over uniform sampling', async () => {
    const { default: GLPK } = await import('glpk.js/node')
    const glpk = await Promise.resolve(GLPK())

    const raw = generateInstance(8, 37)
    const cost = metricClosure(raw.cost)
    const hk = await Promise.resolve(
      glpk.solve(buildHeldKarpLp(cost, glpk), { msglev: glpk.GLP_MSG_OFF }),
    )
    const shadow = symmetrizedShadow(extractArcs(hk.result.vars))
    const targets = scaleShadowToTreePolytope(raw.n, shadow)
    const fit = fitMaxEntropyMarginals(raw.n, targets, { method: 'multiplicative', stepSize: 0.6 })
    const fittedEdges = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
    const uniformEdges = shadow.map(e => ({ u: e.u, v: e.v, weight: 1 }))

    const maxEntStats = sampleThinnessDistribution(raw.n, fittedEdges, shadow, 300, 42)
    const uniformStats = sampleThinnessDistribution(raw.n, uniformEdges, shadow, 300, 42)

    expect(isSpanningTree(raw.n, maxEntStats.bestTree)).toBe(true)
    expect(maxEntStats.min).toBeCloseTo(thinness(maxEntStats.bestTree, shadow, raw.n), 8)
    expect(maxEntStats.mean).toBeLessThan(uniformStats.mean)

    // Best sampled tree beats the deterministic max-shadow greedy tree (1.50).
    const greedyThinness = thinness(spanningTreeByWeight(raw.n, shadow, 'max'), shadow, raw.n)
    expect(maxEntStats.min).toBeLessThanOrEqual(greedyThinness)

    // BFS, Random MST, and allCutRatios all produce valid outputs.
    const bfs = bfsSpanningTree(raw.n, shadow, 0)
    expect(isSpanningTree(raw.n, bfs)).toBe(true)

    const rmst = sampleRandomMstDistribution(raw.n, shadow, shadow, 60, 42)
    expect(isSpanningTree(raw.n, rmst.bestTree)).toBe(true)

    const cuts = allCutRatios(maxEntStats.bestTree, shadow, raw.n)
    expect(cuts).toHaveLength((1 << (raw.n - 1)) - 1)
    expect(Math.max(...cuts.map(c => c.ratio))).toBeCloseTo(maxEntStats.min, 8)
  })
})

describe('chernoffUpperBound and kargerContractionTrace', () => {
  it('decays with mean and overload factor, with exact <= simplified', () => {
    const low = chernoffUpperBound(2, 2)
    const higherMean = chernoffUpperBound(6, 2)
    const higherAlpha = chernoffUpperBound(2, 4)
    expect(low.exact).toBeLessThanOrEqual(low.simplified + 1e-12)
    expect(higherMean.exact).toBeLessThan(low.exact)
    expect(higherAlpha.exact).toBeLessThan(low.exact)
  })

  it('contracts a 6-vertex graph down to 2 supernodes with a valid cut size >= min-cut', () => {
    const twoTriangles: [number, number][] = [
      [0, 1], [1, 2], [2, 0],
      [3, 4], [4, 5], [5, 3],
      [1, 3], [2, 4],
    ]
    const trace = kargerContractionTrace(6, twoTriangles, 3)
    expect(trace.frames[0]!.supernodes).toHaveLength(6)
    expect(trace.frames[trace.frames.length - 1]!.supernodes).toHaveLength(2)
    expect(trace.finalCutSize).toBeGreaterThanOrEqual(2)
  })
})

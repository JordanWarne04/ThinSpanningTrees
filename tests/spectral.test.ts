import { describe, expect, it } from 'vitest'
import { fitMaxEntropyMarginals, scaleShadowToTreePolytope } from '@/algorithms/maxEntropy'
import {
  buildCircularLadder,
  compareSpectralAndCombMethods,
  evaluateVoltageEnergy,
  fourierRungResistance,
  ladderScalingCurve,
  spectralThinness,
} from '@/algorithms/spectral'
import { cutMass, isSpanningTree, thinness } from '@/algorithms/thinness'

describe('circular ladder Held-Karp validity', () => {
  it('has vertex degree 2 everywhere and every cut weight >= 2', () => {
    const ladder = buildCircularLadder(5)
    expect(ladder.n).toBe(10)
    expect(isSpanningTree(ladder.n, ladder.uTree)).toBe(true)
    expect(isSpanningTree(ladder.n, ladder.combTree)).toBe(true)

    // Every vertex has weighted degree 2.
    const deg = new Array<number>(ladder.n).fill(0)
    for (const { u, v, weight } of ladder.edges) {
      deg[u]! += weight
      deg[v]! += weight
    }
    for (const d of deg) {
      expect(d).toBeCloseTo(2, 10)
    }

    // Exhaustively check all 2^(n-1) - 1 cuts have z(delta(S)) >= 2.
    for (let mask = 1; mask < (1 << (ladder.n - 1)); mask += 1) {
      const inS = Array.from({ length: ladder.n }, (_, i) => i > 0 && Boolean(mask & (1 << (i - 1))))
      expect(cutMass(ladder.edges, inS)).toBeGreaterThanOrEqual(2 - 1e-10)
    }
  })
})

describe('spectralThinness and ladder separation', () => {
  it('satisfies comb <= spectral and worstVoltage achieves the Rayleigh quotient', () => {
    const ladder = buildCircularLadder(5)
    const comb = thinness(ladder.uTree, ladder.edges, ladder.n)
    const spec = spectralThinness(ladder.n, ladder.uTree, ladder.edges)

    expect(comb).toBeLessThanOrEqual(ladder.uTreeCombUpperBound + 1e-9)
    expect(spec.spectralThinness).toBeGreaterThanOrEqual(comb - 1e-9)
    expect(spec.spectralThinness).toBeGreaterThanOrEqual(ladder.rungResistance - 1e-9)
    expect(spec.treeEnergy / spec.referenceEnergy).toBeCloseTo(spec.spectralThinness, 6)
  })

  it('grows like 0.5 * sqrt(m) spectrally while combinatorial thinness stays bounded by O(1)', () => {
    const curve = ladderScalingCurve([4, 8, 16, 32])
    expect(curve).toHaveLength(4)

    // Spectral thinness and universal rung lower bound grow monotonically with m.
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i]!.rungResistance).toBeGreaterThan(curve[i - 1]!.rungResistance)
      expect(curve[i]!.uTreeSpectral).toBeGreaterThan(curve[i - 1]!.uTreeSpectral)
    }

    // At m = 32, R_eff(rung) / sqrt(32) is within 1% of 0.5, while combUpperBound < 1.6.
    const last = curve[curve.length - 1]!
    expect(last.rungResistance / Math.sqrt(last.m)).toBeCloseTo(0.5, 2)
    expect(last.combUpperBound).toBeLessThan(1.6)
    expect(last.uTreeSpectral).toBeGreaterThan(2 * last.combUpperBound)
  })

  it('matches the exact Fourier eigenvalue sum and evaluates arbitrary voltage energies', () => {
    for (const m of [4, 8, 16]) {
      const ladder = buildCircularLadder(m)
      expect(fourierRungResistance(m)).toBeCloseTo(ladder.rungResistance, 10)
    }

    const ladder = buildCircularLadder(4)
    const spec = spectralThinness(ladder.n, ladder.uTree, ladder.edges)
    const worstEval = evaluateVoltageEnergy(ladder.uTree, ladder.edges, spec.worstVoltage)
    expect(worstEval.ratio).toBeCloseTo(spec.spectralThinness, 6)

    // 0/1 cut separating outer ring (0..3) from inner ring (4..7):
    // U-tree crosses 1 rung, reference crosses 4 rungs of weight 2/4 = 0.5 each (total mass 2).
    const cutVector = [1, 1, 1, 1, 0, 0, 0, 0]
    const cutEval = evaluateVoltageEnergy(ladder.uTree, ladder.edges, cutVector)
    expect(cutEval.treeEnergy).toBeCloseTo(1, 10)
    expect(cutEval.referenceEnergy).toBeCloseTo(2, 10)
    expect(cutEval.ratio).toBeCloseTo(0.5, 10)
  })

  it('compares spectral and combinatorial thinness across all five methods with comb <= spec', () => {
    const ladder = buildCircularLadder(4)
    const targets = scaleShadowToTreePolytope(ladder.n, ladder.edges)
    const fit = fitMaxEntropyMarginals(ladder.n, targets, { method: 'multiplicative', stepSize: 0.6 })
    const fitted = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))

    const rows = compareSpectralAndCombMethods(ladder.n, fitted, ladder.edges, 40, 17)
    expect(rows).toHaveLength(5)
    for (const row of rows) {
      expect(row.meanSpec).toBeGreaterThanOrEqual(row.meanComb - 1e-9)
      expect(row.minSpec).toBeGreaterThanOrEqual(row.minComb - 1e-9)
    }
  })
})

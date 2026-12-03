import { describe, expect, it } from 'vitest'
import { mulberry32 } from '@/algorithms/random'
import {
  convergenceCurve,
  effectiveResistances,
  electricalFlow,
  empiricalEdgeFrequencies,
  weightedLaplacian,
  wilsonSample,
  wilsonTrace,
} from '@/algorithms/resistance'
import { isSpanningTree, type WeightedEdge } from '@/algorithms/thinness'
import { RESISTANCE_PRESETS } from '@/chapters/resistance/presetGraphs'

describe('weightedLaplacian', () => {
  it('is symmetric with zero row sums', () => {
    const edges: WeightedEdge[] = [
      { u: 0, v: 1, weight: 2 },
      { u: 1, v: 2, weight: 3 },
      { u: 0, v: 2, weight: 0.5 },
    ]
    const L = weightedLaplacian(3, edges)
    for (let i = 0; i < 3; i += 1) {
      let rowSum = 0
      for (let j = 0; j < 3; j += 1) {
        expect(L.get(i, j)).toBeCloseTo(L.get(j, i), 10)
        rowSum += L.get(i, j)
      }
      expect(rowSum).toBeCloseTo(0, 10)
    }
  })
})

describe('effectiveResistances', () => {
  it('gives R_eff = 1/lambda and probability 1 on every edge of a tree (bridges)', () => {
    const edges: WeightedEdge[] = [
      { u: 0, v: 1, weight: 2 },
      { u: 1, v: 2, weight: 0.5 },
      { u: 2, v: 3, weight: 4 },
    ]
    const res = effectiveResistances(4, edges)
    for (const edge of res) {
      expect(edge.resistance).toBeCloseTo(1 / edge.weight, 8)
      expect(edge.probability).toBeCloseTo(1, 8)
    }
  })

  it('matches closed-form values on a cycle C_n and complete graph K_n', () => {
    // C_5 with unit weights: every edge has R_eff = (n - 1) / n = 0.8
    const c5: WeightedEdge[] = Array.from({ length: 5 }, (_, i) => ({
      u: i,
      v: (i + 1) % 5,
      weight: 1,
    }))
    for (const edge of effectiveResistances(5, c5)) {
      expect(edge.resistance).toBeCloseTo(4 / 5, 8)
      expect(edge.probability).toBeCloseTo(4 / 5, 8)
    }

    // K_4 with unit weights: every edge has R_eff = 2 / n = 0.5
    const k4: WeightedEdge[] = []
    for (let u = 0; u < 4; u += 1) {
      for (let v = u + 1; v < 4; v += 1) {
        k4.push({ u, v, weight: 1 })
      }
    }
    for (const edge of effectiveResistances(4, k4)) {
      expect(edge.resistance).toBeCloseTo(0.5, 8)
      expect(edge.probability).toBeCloseTo(0.5, 8)
    }
  })

  it('satisfies Foster theorem (sum of inclusion probabilities equals n - 1) for arbitrary weights', () => {
    const edges: WeightedEdge[] = [
      { u: 0, v: 1, weight: 1.5 },
      { u: 0, v: 2, weight: 0.4 },
      { u: 1, v: 2, weight: 3.2 },
      { u: 2, v: 3, weight: 0.7 },
      { u: 3, v: 4, weight: 2.1 },
      { u: 3, v: 5, weight: 1.1 },
      { u: 4, v: 5, weight: 5.0 },
    ]
    const res = effectiveResistances(6, edges)
    const sum = res.reduce((acc, e) => acc + e.probability, 0)
    expect(sum).toBeCloseTo(5, 8)
    // Edge (2, 3) is a bridge -> probability must be 1.
    const bridge = res.find(e => e.u === 2 && e.v === 3)!
    expect(bridge.probability).toBeCloseTo(1, 8)
  })

  it('increases an edge probability when its conductance increases and decreases parallel edges', () => {
    const base: WeightedEdge[] = [
      { u: 0, v: 1, weight: 1 },
      { u: 1, v: 2, weight: 1 },
      { u: 2, v: 3, weight: 1 },
      { u: 3, v: 0, weight: 1 },
      { u: 0, v: 2, weight: 1 },
    ]
    const boosted = base.map((e, i) => (i === 4 ? { ...e, weight: 4 } : e))
    const rBase = effectiveResistances(4, base)
    const rBoosted = effectiveResistances(4, boosted)

    expect(rBoosted[4]!.probability).toBeGreaterThan(rBase[4]!.probability)
    for (let i = 0; i < 4; i += 1) {
      expect(rBoosted[i]!.probability).toBeLessThan(rBase[i]!.probability)
    }
  })
})

describe('wilsonSample and empirical convergence', () => {
  const barbell: WeightedEdge[] = [
    // Left K4: 0, 1, 2, 3
    { u: 0, v: 1, weight: 1 },
    { u: 0, v: 2, weight: 1 },
    { u: 0, v: 3, weight: 1 },
    { u: 1, v: 2, weight: 1 },
    { u: 1, v: 3, weight: 1 },
    { u: 2, v: 3, weight: 1 },
    // Bridge: 3 - 4
    { u: 3, v: 4, weight: 1 },
    // Right triangle: 4, 5, 6 with varied conductances
    { u: 4, v: 5, weight: 3 },
    { u: 5, v: 6, weight: 2 },
    { u: 4, v: 6, weight: 0.5 },
  ]

  it('always produces a valid spanning tree containing every bridge', () => {
    const random = mulberry32(42)
    for (let i = 0; i < 50; i += 1) {
      const tree = wilsonSample(7, barbell, random)
      expect(isSpanningTree(7, tree)).toBe(true)
      const hasBridge = tree.some(([u, v]) => (u === 3 && v === 4) || (u === 4 && v === 3))
      expect(hasBridge).toBe(true)
    }
  })

  it('converges to Kirchhoff edge probabilities over many samples', () => {
    const { edges, maxError } = empiricalEdgeFrequencies(7, barbell, 4000, 123)
    expect(maxError).toBeLessThan(0.03)
    const bridge = edges.find(e => e.u === 3 && e.v === 4)!
    expect(bridge.empirical).toBe(1)
  })
})

describe('electricalFlow', () => {
  it('satisfies KCL, matches R_eff, and puts lambda * R_eff current on the terminal edge', () => {
    const barbell = RESISTANCE_PRESETS[0]!
    const res = effectiveResistances(barbell.points.length, barbell.edges)
    // Test on a non-bridge edge (A-C, index 1) and on the bridge (D-E, index 6).
    for (const idx of [1, 6]) {
      const target = barbell.edges[idx]!
      const flow = electricalFlow(barbell.points.length, barbell.edges, target.u, target.v)
      expect(flow.maxKclResidual).toBeLessThan(1e-10)
      expect(flow.potentials[target.v]).toBeCloseTo(0, 10)
      expect(flow.effectiveResistance).toBeCloseTo(res[idx]!.resistance, 8)
      const directCurrent = flow.edgeCurrents[idx]!.current
      expect(directCurrent).toBeCloseTo(res[idx]!.probability, 8)
    }
  })
})

describe('wilsonTrace and convergenceCurve', () => {
  it('traces a valid spanning tree from init to done', () => {
    const grid = RESISTANCE_PRESETS[1]!
    const { frames, tree } = wilsonTrace(grid.points.length, grid.edges, mulberry32(9))
    expect(frames[0]!.kind).toBe('init')
    expect(frames[frames.length - 1]!.kind).toBe('done')
    expect(isSpanningTree(grid.points.length, tree)).toBe(true)
  })

  it('produces shrinking errors along the convergence curve', () => {
    const k6 = RESISTANCE_PRESETS[3]!
    const curve = convergenceCurve(k6.points.length, k6.edges, [25, 250, 2000], 11)
    expect(curve).toHaveLength(3)
    expect(curve[2]!.rmse).toBeLessThan(curve[0]!.rmse)
    expect(curve[2]!.maxError).toBeLessThan(0.04)
  })
})

describe('resistance presets', () => {
  it('are connected and satisfy Foster theorem with exact expected bridge probability', () => {
    expect(RESISTANCE_PRESETS).toHaveLength(4)
    for (const preset of RESISTANCE_PRESETS) {
      const res = effectiveResistances(preset.points.length, preset.edges)
      const sum = res.reduce((acc, e) => acc + e.probability, 0)
      expect(sum).toBeCloseTo(preset.points.length - 1, 8)
    }
    const barbell = RESISTANCE_PRESETS[0]!
    const res = effectiveResistances(barbell.points.length, barbell.edges)
    expect(res[barbell.initialEdgeIndex]!.probability).toBeCloseTo(1, 8)
  })
})

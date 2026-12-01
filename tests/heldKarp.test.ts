import { describe, expect, it } from 'vitest'
import { optimalTour } from '@/algorithms/exactTour'
import {
  arcName,
  buildHeldKarpLp,
  extractArcs,
  isFractional,
  parseArcName,
  type GlpkConstants,
} from '@/algorithms/heldKarpLp'
import { generateInstance } from '@/algorithms/instance'

const FAKE_CONSTANTS: GlpkConstants = { GLP_MIN: 1, GLP_FX: 5, GLP_LO: 2, GLP_DB: 4 }

describe('generateInstance', () => {
  it('is deterministic for a given seed and asymmetric', () => {
    const a = generateInstance(8, 37)
    const b = generateInstance(8, 37)
    expect(a.cost).toEqual(b.cost)

    const asymmetricPair = a.cost.some((row, u) =>
      row.some((value, v) => u !== v && value !== a.cost[v]![u]))
    expect(asymmetricPair).toBe(true)
  })

  it('produces positive integer costs off the diagonal', () => {
    const { n, cost } = generateInstance(6, 123)
    for (let u = 0; u < n; u += 1) {
      for (let v = 0; v < n; v += 1) {
        if (u === v) {
          expect(cost[u]![v]).toBe(0)
        }
        else {
          expect(cost[u]![v]).toBeGreaterThan(0)
          expect(Number.isInteger(cost[u]![v])).toBe(true)
        }
      }
    }
  })
})

describe('buildHeldKarpLp', () => {
  const n = 5
  const lp = buildHeldKarpLp(generateInstance(n, 1).cost, FAKE_CONSTANTS)

  it('creates one bounded variable per directed arc', () => {
    expect(lp.objective.vars).toHaveLength(n * (n - 1))
    expect(lp.bounds).toHaveLength(n * (n - 1))
    for (const bound of lp.bounds!) {
      expect(bound).toMatchObject({ type: FAKE_CONSTANTS.GLP_DB, lb: 0, ub: 1 })
    }
  })

  it('creates degree constraints and every cut constraint', () => {
    const degreeRows = lp.subjectTo.filter(row => /^(?:in|out)_/.test(row.name))
    const cutRows = lp.subjectTo.filter(row => row.name.startsWith('cut_'))
    expect(degreeRows).toHaveLength(2 * n)
    expect(cutRows).toHaveLength(2 ** n - 2)
    for (const row of degreeRows) {
      expect(row.bnds).toMatchObject({ type: FAKE_CONSTANTS.GLP_FX, lb: 1 })
      expect(row.vars).toHaveLength(n - 1)
    }
    for (const row of cutRows) {
      expect(row.bnds).toMatchObject({ type: FAKE_CONSTANTS.GLP_LO, lb: 1 })
    }
  })

  it('round-trips arc names', () => {
    expect(parseArcName(arcName(3, 7))).toEqual({ u: 3, v: 7 })
    expect(parseArcName('out_3')).toBeNull()
  })
})

describe('solution helpers', () => {
  it('extracts and sorts carried arcs, dropping zeros', () => {
    const arcs = extractArcs({ x_0_1: 1, x_1_2: 0.5, x_2_0: 0, out_0: 1 })
    expect(arcs).toEqual([
      { u: 0, v: 1, value: 1 },
      { u: 1, v: 2, value: 0.5 },
    ])
  })

  it('classifies fractional values', () => {
    expect(isFractional(0.5)).toBe(true)
    expect(isFractional(1)).toBe(false)
    expect(isFractional(0)).toBe(false)
  })
})

describe('optimalTour', () => {
  it('finds the unique cheap cycle in a crafted instance', () => {
    const cost = [
      [0, 1, 9, 9],
      [9, 0, 1, 9],
      [9, 9, 0, 1],
      [1, 9, 9, 0],
    ]
    expect(optimalTour(cost)).toEqual({ order: [0, 1, 2, 3], cost: 4 })
  })

  it('guards against instances too large for exact search', () => {
    const big = Array.from({ length: 12 }, () => Array.from({ length: 12 }, () => 1))
    expect(() => optimalTour(big)).toThrow(RangeError)
  })
})

describe('held-karp relaxation solved by GLPK (node build)', () => {
  it('lower-bounds the optimal tour, strictly on the fractional seed', async () => {
    const { default: GLPK } = await import('glpk.js/node')
    const glpk = await Promise.resolve(GLPK())
    const instance = generateInstance(8, 37)

    const lp = buildHeldKarpLp(instance.cost, glpk)
    const outcome = await Promise.resolve(glpk.solve(lp, { msglev: glpk.GLP_MSG_OFF }))

    expect(outcome.result.status).toBe(glpk.GLP_OPT)
    const tour = optimalTour(instance.cost)
    expect(outcome.result.z).toBeLessThan(tour.cost)
    expect(outcome.result.z).toBeCloseTo(330.5, 5)

    const fractional = extractArcs(outcome.result.vars).filter(arc => isFractional(arc.value))
    expect(fractional.length).toBeGreaterThan(0)
  })
})

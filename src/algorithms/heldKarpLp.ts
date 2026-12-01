/**
 * Held-Karp LP relaxation of ATSP, built for glpk.js. Pure: no Vue, no DOM.
 * For the small instances used in the article, every cut constraint is
 * enumerated explicitly (2ⁿ − 2 of them), so the LP is solved exactly.
 */
import type { LP } from 'glpk.js'

/** The subset of GLPK numeric constants the builder needs (taken from a loaded solver). */
export interface GlpkConstants {
  /** Objective direction: minimize. */
  GLP_MIN: number
  /** Bound type: fixed (lb = ub). */
  GLP_FX: number
  /** Bound type: lower bound only. */
  GLP_LO: number
  /** Bound type: double bound (lb and ub). */
  GLP_DB: number
}

export interface ArcValue {
  u: number
  v: number
  value: number
}

const MAX_LP_CITIES = 12

export function arcName(u: number, v: number): string {
  return `x_${u}_${v}`
}

export function parseArcName(name: string): { u: number, v: number } | null {
  const match = /^x_(\d+)_(\d+)$/.exec(name)
  return match ? { u: Number(match[1]), v: Number(match[2]) } : null
}

/** Build the Held-Karp LP: degree constraints plus every subtour-elimination cut. */
export function buildHeldKarpLp(cost: number[][], constants: GlpkConstants): LP {
  const n = cost.length
  if (n < 3 || n > MAX_LP_CITIES) {
    throw new RangeError(`cut enumeration needs 3 to ${MAX_LP_CITIES} cities, got ${n}`)
  }

  const objectiveVars = []
  const bounds = []
  for (let u = 0; u < n; u += 1) {
    for (let v = 0; v < n; v += 1) {
      if (u !== v) {
        objectiveVars.push({ name: arcName(u, v), coef: cost[u]![v]! })
        bounds.push({ name: arcName(u, v), type: constants.GLP_DB, lb: 0, ub: 1 })
      }
    }
  }

  const subjectTo: LP['subjectTo'] = []
  for (let u = 0; u < n; u += 1) {
    const out = []
    const into = []
    for (let v = 0; v < n; v += 1) {
      if (u !== v) {
        out.push({ name: arcName(u, v), coef: 1 })
        into.push({ name: arcName(v, u), coef: 1 })
      }
    }
    subjectTo.push({ name: `out_${u}`, vars: out, bnds: { type: constants.GLP_FX, lb: 1, ub: 1 } })
    subjectTo.push({ name: `in_${u}`, vars: into, bnds: { type: constants.GLP_FX, lb: 1, ub: 1 } })
  }

  // Every proper non-empty S ⊂ V must ship at least one unit outward.
  for (let mask = 1; mask < (1 << n) - 1; mask += 1) {
    const vars = []
    for (let u = 0; u < n; u += 1) {
      if (!(mask & (1 << u))) {
        continue
      }
      for (let v = 0; v < n; v += 1) {
        if (u !== v && !(mask & (1 << v))) {
          vars.push({ name: arcName(u, v), coef: 1 })
        }
      }
    }
    subjectTo.push({ name: `cut_${mask}`, vars, bnds: { type: constants.GLP_LO, lb: 1, ub: 1 } })
  }

  return {
    name: 'held_karp',
    objective: { direction: constants.GLP_MIN, name: 'total_cost', vars: objectiveVars },
    subjectTo,
    bounds,
  }
}

/** Arcs carrying non-negligible LP value, sorted heaviest first. */
export function extractArcs(vars: Record<string, number>, epsilon = 1e-6): ArcValue[] {
  const arcs: ArcValue[] = []
  for (const [name, value] of Object.entries(vars)) {
    const arc = parseArcName(name)
    if (arc && value > epsilon) {
      arcs.push({ ...arc, value })
    }
  }
  return arcs.sort((a, b) => b.value - a.value)
}

export function isFractional(value: number, epsilon = 1e-6): boolean {
  return value > epsilon && value < 1 - epsilon
}

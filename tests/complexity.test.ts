import { describe, expect, it } from 'vitest'
import {
  bruteForceOperations,
  estimatedSeconds,
  heldKarpOperations,
  tourCount,
} from '@/algorithms/complexity'
import { AGE_OF_UNIVERSE_SECONDS, formatDuration, toScientificParts } from '@/lib/format'

describe('complexity estimates', () => {
  it('counts directed tours with a fixed home city', () => {
    expect(tourCount(2)).toBe(1)
    expect(tourCount(4)).toBe(6)
    expect(tourCount(11)).toBe(3_628_800)
  })

  it('rejects invalid city counts', () => {
    expect(() => tourCount(1)).toThrow(RangeError)
    expect(() => tourCount(4.5)).toThrow(RangeError)
    expect(() => tourCount(200)).toThrow(RangeError)
  })

  it('derives operation counts from the city count', () => {
    expect(bruteForceOperations(4)).toBe(24)
    expect(heldKarpOperations(10)).toBe(100 * 1024)
  })

  it('converts operations to wall-clock seconds', () => {
    expect(estimatedSeconds(5e10, 1e10)).toBe(5)
    expect(() => estimatedSeconds(1, 0)).toThrow(RangeError)
  })
})

describe('formatDuration', () => {
  it('picks readable units across magnitudes', () => {
    expect(formatDuration(5e-9)).toBe('5 nanoseconds')
    expect(formatDuration(0.25)).toBe('250 milliseconds')
    expect(formatDuration(90)).toBe('1.5 minutes')
    expect(formatDuration(3 * 86_400)).toBe('3 days')
    expect(formatDuration(2 * 31_557_600)).toBe('2 years')
  })

  it('expresses astronomic durations in ages of the universe', () => {
    expect(formatDuration(2 * AGE_OF_UNIVERSE_SECONDS)).toBe('2 × the age of the universe')
    expect(formatDuration(1e130)).toContain('10^')
  })

  it('rejects negative and non-finite durations', () => {
    expect(() => formatDuration(-1)).toThrow(RangeError)
    expect(() => formatDuration(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})

describe('toScientificParts', () => {
  it('splits a large count into mantissa and exponent', () => {
    expect(toScientificParts(2.652528598121911e32)).toEqual({ mantissa: '2.7', exponent: 32 })
  })
})

/** Human-readable formatting for durations and large counts. */

/** One Julian year, in seconds. */
export const SECONDS_PER_YEAR = 31_557_600

/** Age of the universe (~13.8 billion years), in seconds. */
export const AGE_OF_UNIVERSE_SECONDS = 4.35e17

const UNIT_STEPS = [
  { below: 1e-6, unit: 'nanosecond', divisor: 1e-9 },
  { below: 1e-3, unit: 'microsecond', divisor: 1e-6 },
  { below: 1, unit: 'millisecond', divisor: 1e-3 },
  { below: 60, unit: 'second', divisor: 1 },
  { below: 3_600, unit: 'minute', divisor: 60 },
  { below: 86_400, unit: 'hour', divisor: 3_600 },
  { below: SECONDS_PER_YEAR, unit: 'day', divisor: 86_400 },
] as const

function unitFormatter(unit: string): Intl.NumberFormat {
  return new Intl.NumberFormat('en', {
    style: 'unit',
    unit,
    unitDisplay: 'long',
    maximumSignificantDigits: 3,
  })
}

const compactFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  compactDisplay: 'long',
  maximumSignificantDigits: 3,
})

/** Render a non-negative duration with a unit matched to its magnitude. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError(`duration must be a non-negative finite number, got ${seconds}`)
  }

  for (const { below, unit, divisor } of UNIT_STEPS) {
    if (seconds < below) {
      return unitFormatter(unit).format(seconds / divisor)
    }
  }

  const years = seconds / SECONDS_PER_YEAR
  if (years < 1_000) {
    return unitFormatter('year').format(years)
  }
  if (seconds < AGE_OF_UNIVERSE_SECONDS) {
    return `${compactFormatter.format(years)} years`
  }

  const universeAges = seconds / AGE_OF_UNIVERSE_SECONDS
  if (universeAges < 1e6) {
    return `${new Intl.NumberFormat('en', { maximumSignificantDigits: 3 }).format(universeAges)} × the age of the universe`
  }
  return `10^${Math.round(Math.log10(universeAges))} × the age of the universe`
}

/** Split a large positive number into scientific-notation parts for display. */
export function toScientificParts(value: number): { mantissa: string, exponent: number } {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`value must be a positive finite number, got ${value}`)
  }
  const exponent = Math.floor(Math.log10(value))
  return { mantissa: (value / 10 ** exponent).toFixed(1), exponent }
}

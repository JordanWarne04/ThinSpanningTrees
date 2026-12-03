<script setup lang="ts">
import { computed, ref } from 'vue'
import { fourierRungResistance } from '@/algorithms/spectral'
import MathExpression from '@/components/math/MathExpression.vue'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive intuition figure for the circular ladder C_m x K_2:
 * travelling L steps along the rails costs ~ L / (1 - 1/m) in series,
 * while crossing 2L + 1 parallel rungs of conductance 2/m costs ~ m / (2(2L + 1)).
 * Balancing the two yields L* ~ sqrt(m) / 2 and total resistance ~ sqrt(m) / 2.
 */
const mSlider = ref([16])
const lSlider = ref([4])

const m = computed(() => mSlider.value[0] ?? 16)
const maxL = computed(() => Math.floor(m.value / 2))
const L = computed(() => Math.min(lSlider.value[0] ?? 4, maxL.value))

const exactRungReff = computed(() => fourierRungResistance(m.value))

function railResistance(steps: number, length: number): number {
  const wRail = 1 - 1 / length
  // Two half-paths in parallel along top and bottom rails (effective factor 1/2 * 2 = 1).
  return steps / (2 * wRail)
}

function parallelRungResistance(steps: number, length: number): number {
  const count = Math.min(length, 2 * steps + 1)
  return length / (2 * count)
}

function modelTotal(steps: number, length: number): number {
  return railResistance(steps, length) + parallelRungResistance(steps, length)
}

const currentRail = computed(() => railResistance(L.value, m.value))
const currentRung = computed(() => parallelRungResistance(L.value, m.value))
const currentTotal = computed(() => currentRail.value + currentRung.value)

const WIDTH = 320
const HEIGHT = 148
const PAD_L = 34
const PAD_R = 14
const PAD_T = 14
const PAD_B = 26

const maxY = computed(() => Math.max(4, modelTotal(0, m.value) * 0.65, exactRungReff.value * 2.6))

function mapX(steps: number): number {
  return PAD_L + (steps / Math.max(1, maxL.value)) * (WIDTH - PAD_L - PAD_R)
}

function mapY(val: number): number {
  const clamped = Math.min(maxY.value, Math.max(0, val))
  return PAD_T + (1 - clamped / maxY.value) * (HEIGHT - PAD_T - PAD_B)
}

function buildCurve(fn: (s: number) => number): string {
  const pts: string[] = []
  const samples = 40
  for (let i = 0; i <= samples; i += 1) {
    const s = (i / samples) * maxL.value
    pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(s).toFixed(1)} ${mapY(fn(s)).toFixed(1)}`)
  }
  return pts.join(' ')
}

const totalPath = computed(() => buildCurve(s => modelTotal(s, m.value)))
const railPath = computed(() => buildCurve(s => railResistance(s, m.value)))
const rungPath = computed(() => buildCurve(s => parallelRungResistance(s, m.value)))
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive rail versus rung spreading trade-off">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 29</span>
      <span>INTUITION: RAIL DISTANCE VERSUS PARALLEL RUNGS</span>
    </div>

    <div class="mt-4 grid items-center gap-6 sm:grid-cols-[1fr_1.15fr]">
      <div class="flex flex-col gap-4">
        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-foreground">Ladder length <strong class="font-mono text-primary">m = {{ m }}</strong></span>
            <span class="font-mono text-[11px] text-muted-foreground">rung conductance 2/m = {{ (2 / m).toFixed(3) }}</span>
          </div>
          <Slider
            v-model="mSlider"
            class="mt-2.5"
            :min="6"
            :max="36"
            :step="2"
            aria-label="Ladder length m for spreading trade-off"
          />
        </div>

        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-foreground">Spreading distance <strong class="font-mono text-primary">L = {{ L }}</strong></span>
            <span class="font-mono text-[11px] text-muted-foreground">{{ Math.min(m, 2 * L + 1) }} parallel rungs used</span>
          </div>
          <Slider
            v-model="lSlider"
            class="mt-2.5"
            :min="0"
            :max="maxL"
            :step="1"
            aria-label="Current spreading distance L along rails"
          />
        </div>

        <dl class="grid grid-cols-2 gap-2.5 rounded-md border bg-secondary/40 px-3 py-2.5 text-xs">
          <div>
            <dt class="text-[10px] tracking-[0.14em] text-muted-foreground">RAIL + RUNG MODEL</dt>
            <dd class="mt-0.5 font-mono text-sm font-medium text-primary">
              {{ currentRail.toFixed(2) }} + {{ currentRung.toFixed(2) }} = {{ currentTotal.toFixed(2) }}
            </dd>
          </div>
          <div>
            <dt class="text-[10px] tracking-[0.14em] text-muted-foreground">
              EXACT FOURIER <MathExpression expr="R_{\mathrm{eff}}" />
            </dt>
            <dd class="mt-0.5 font-mono text-sm font-medium text-foreground">
              {{ exactRungReff.toFixed(3) }}
              <span class="text-[10px] font-normal text-muted-foreground">
                (<MathExpression expr="\tfrac{1}{2}\sqrt{m} =" /> {{ (0.5 * Math.sqrt(m)).toFixed(2) }})
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <svg
        class="mx-auto block w-full max-w-90"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="Trade-off curve of heuristic rail resistance rising linearly with L,
          parallel rung resistance falling like m over L, and their sum reaching a minimum
          of order square root of m."
      >
        <line :x1="PAD_L" :y1="HEIGHT - PAD_B" :x2="WIDTH - PAD_R" :y2="HEIGHT - PAD_B" stroke="#deddd5" stroke-width="1" />
        <line :x1="PAD_L" :y1="PAD_T" :x2="PAD_L" :y2="HEIGHT - PAD_B" stroke="#deddd5" stroke-width="1" />

        <!-- Exact Fourier R_eff horizontal reference -->
        <line
          :x1="PAD_L" :y1="mapY(exactRungReff)" :x2="WIDTH - PAD_R" :y2="mapY(exactRungReff)"
          stroke="#9a9b93" stroke-dasharray="2 3" stroke-width="1"
        />

        <!-- Component curves -->
        <path :d="railPath" fill="none" stroke="#292b28" stroke-dasharray="4 3" stroke-width="1.4" />
        <path :d="rungPath" fill="none" stroke="#43607a" stroke-dasharray="4 3" stroke-width="1.4" />
        <path :d="totalPath" fill="none" stroke="#b8512c" stroke-width="2.2" />

        <!-- Current L marker -->
        <circle :cx="mapX(L)" :cy="mapY(currentTotal)" r="4.5" fill="#b8512c" />

        <text :x="PAD_L" :y="HEIGHT - 7" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">L=0</text>
        <text :x="mapX(maxL / 2)" :y="HEIGHT - 7" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">L={{ Math.round(maxL / 2) }}</text>
        <text :x="WIDTH - PAD_R" :y="HEIGHT - 7" text-anchor="end" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">L={{ maxL }}</text>
      </svg>
    </div>

    <p class="mt-3 text-xs leading-relaxed text-muted-foreground">
      <strong>Intuition only (heuristic model):</strong> if current spreads distance
      <MathExpression expr="L" /> along the rails (dark dashed, rising linearly with
      <MathExpression expr="L" />) to share <MathExpression expr="2L + 1" /> parallel
      rungs (slate dashed, falling like <MathExpression expr="m / L" />), the sum
      (terracotta) bottoms out near <MathExpression expr="L^* \approx \sqrt{m}/2" />
      with total resistance <MathExpression expr="\Theta(\sqrt{m})" />. The rigorous
      proof below uses the exact Fourier eigenvalues of the circular ladder.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { chernoffUpperBound } from '@/algorithms/concentration'
import MathExpression from '@/components/math/MathExpression.vue'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive explorer for the multiplicative Chernoff bound on a single cut:
 * Pr[|T cap delta(S)| >= alpha * mu_S] <= (e^(alpha - 1) / alpha^alpha)^mu_S.
 */
const meanSlider = ref([3.0])
const alphaSlider = ref([3.0])

const mu = computed(() => meanSlider.value[0] ?? 3.0)
const alpha = computed(() => alphaSlider.value[0] ?? 3.0)

const bound = computed(() => chernoffUpperBound(mu.value, alpha.value))

const WIDTH = 300
const HEIGHT = 132
const PAD_L = 36
const PAD_R = 14
const PAD_T = 14
const PAD_B = 26
const MIN_LOG10 = -12

function mapX(a: number): number {
  return PAD_L + ((a - 1.2) / (8.0 - 1.2)) * (WIDTH - PAD_L - PAD_R)
}

function mapY(prob: number): number {
  const logVal = Math.max(MIN_LOG10, Math.log10(Math.max(1e-30, prob)))
  const frac = (logVal - MIN_LOG10) / (0 - MIN_LOG10)
  return PAD_T + (1 - frac) * (HEIGHT - PAD_T - PAD_B)
}

const curvePath = computed(() => {
  const pts: string[] = []
  for (let i = 0; i <= 48; i += 1) {
    const a = 1.2 + (i / 48) * (8.0 - 1.2)
    const p = chernoffUpperBound(mu.value, a).exact
    pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(a).toFixed(1)} ${mapY(p).toFixed(1)}`)
  }
  return pts.join(' ')
})

function formatProb(p: number): string {
  if (p >= 0.01) return p.toFixed(3)
  if (p < 1e-30) return '< 10^-30'
  return p.toExponential(2)
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive Chernoff tail bound explorer">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 24</span>
      <span>THE CHERNOFF TAIL BOUND</span>
    </div>

    <div class="mt-4 grid items-center gap-6 sm:grid-cols-[1.05fr_1fr]">
      <div class="flex flex-col gap-4">
        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-foreground">
              Expected crossings
              <strong class="font-mono text-primary"><MathExpression expr="\mu_S =" /> {{ mu.toFixed(1) }}</strong>
            </span>
            <span class="font-mono text-[11px] text-muted-foreground">threshold <MathExpression expr="\ge" /> {{ (alpha * mu).toFixed(1) }}</span>
          </div>
          <Slider
            v-model="meanSlider"
            class="mt-2.5"
            :min="1.0"
            :max="12.0"
            :step="0.5"
            aria-label="Expected cut crossings mu_S"
          />
        </div>

        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-foreground">
              Overload factor
              <strong class="font-mono text-primary"><MathExpression expr="\alpha =" /> {{ alpha.toFixed(1) }}</strong>
            </span>
            <span class="font-mono text-[11px] text-muted-foreground">ratio multiple</span>
          </div>
          <Slider
            v-model="alphaSlider"
            class="mt-2.5"
            :min="1.2"
            :max="8.0"
            :step="0.2"
            aria-label="Overload factor alpha"
          />
        </div>

        <div class="grid grid-cols-2 gap-3 rounded-md border bg-secondary/40 px-3 py-2.5 text-xs">
          <div>
            <span class="block text-[10px] tracking-[0.14em] text-muted-foreground">EXACT CHERNOFF</span>
            <span class="font-mono text-sm font-medium text-primary">{{ formatProb(bound.exact) }}</span>
          </div>
          <div>
            <span class="block text-[10px] tracking-[0.14em] text-muted-foreground">
              SIMPLIFIED <MathExpression expr="(e/\alpha)^{\alpha\mu}" />
            </span>
            <span class="font-mono text-sm font-medium text-foreground">{{ formatProb(bound.simplified) }}</span>
          </div>
        </div>
      </div>

      <svg
        class="mx-auto block w-full max-w-85"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="Log-scale plot of the Chernoff tail bound versus overload factor alpha
          for the selected expected crossings mu_S, showing super-exponential downward curvature."
      >
        <!-- Horizontal log gridlines -->
        <g v-for="exp in [0, -4, -8, -12]" :key="exp">
          <line
            :x1="PAD_L" :y1="mapY(10 ** exp)" :x2="WIDTH - PAD_R" :y2="mapY(10 ** exp)"
            stroke="#eeece5" stroke-width="1"
          />
          <text
            :x="PAD_L - 4" :y="mapY(10 ** exp) + 3"
            text-anchor="end" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63"
          >10^{{ exp }}</text>
        </g>

        <path :d="curvePath" fill="none" stroke="#292b28" stroke-width="2" />
        <circle :cx="mapX(alpha)" :cy="mapY(bound.exact)" r="5" fill="#b8512c" />

        <text :x="mapX(1.2)" :y="HEIGHT - 6" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">α=1.2</text>
        <text :x="mapX(4.6)" :y="HEIGHT - 6" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">4.6</text>
        <text :x="mapX(8.0)" :y="HEIGHT - 6" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">8.0</text>
      </svg>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Watch the downward bend on the log scale as <MathExpression expr="\alpha" /> grows:
      the bound decays <strong>exponentially</strong> in the expected crossings
      <MathExpression expr="\mu_S" /> and <strong>super-exponentially</strong>
      asymptotically in the overload factor <MathExpression expr="\alpha" />. Large cuts
      (large <MathExpression expr="\mu_S" />) therefore fail with astronomically smaller
      probability than small cuts.
    </p>
  </div>
</template>

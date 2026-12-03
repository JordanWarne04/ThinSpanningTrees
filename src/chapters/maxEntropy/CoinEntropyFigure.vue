<script setup lang="ts">
import { computed, ref } from 'vue'
import { Slider } from '@/components/ui/slider'

/**
 * Minimal interactive Shannon entropy explorer on a single biased coin:
 * H(p) = -p log(p) - (1 - p) log(1 - p) in nats.
 */
const prob = ref([0.5])
const p = computed(() => prob.value[0] ?? 0.5)

function binaryEntropy(x: number): number {
  if (x <= 0 || x >= 1) {
    return 0
  }
  return -x * Math.log(x) - (1 - x) * Math.log(1 - x)
}

const entropy = computed(() => binaryEntropy(p.value))
const maxEntropy = Math.log(2)

const WIDTH = 280
const HEIGHT = 110
const PAD_X = 28
const PAD_TOP = 16
const BASE_Y = 86

function mapX(x: number): number {
  return PAD_X + x * (WIDTH - 2 * PAD_X)
}

function mapY(h: number): number {
  return BASE_Y - (h / maxEntropy) * (BASE_Y - PAD_TOP)
}

const curvePath = (() => {
  const pts: string[] = []
  for (let i = 0; i <= 50; i += 1) {
    const x = i / 50
    pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(binaryEntropy(x)).toFixed(1)}`)
  }
  return pts.join(' ')
})()
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive coin-flip Shannon entropy">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 20</span>
      <span>SHANNON ENTROPY ON A SINGLE COIN</span>
    </div>

    <div class="mt-4 grid items-center gap-6 sm:grid-cols-[1fr_1.1fr]">
      <div class="flex flex-col gap-3">
        <div class="flex items-baseline justify-between text-xs">
          <span class="text-foreground">Heads probability <strong class="font-mono text-primary">p = {{ p.toFixed(2) }}</strong></span>
          <span class="font-mono text-muted-foreground">Tails = {{ (1 - p).toFixed(2) }}</span>
        </div>
        <Slider
          v-model="prob"
          :min="0"
          :max="1"
          :step="0.02"
          aria-label="Coin heads probability p"
        />
        <div class="rounded-md border bg-secondary/40 px-3 py-2 text-xs">
          <span class="text-[10px] tracking-[0.14em] text-muted-foreground">ENTROPY H(p)</span>
          <div class="mt-0.5 font-mono text-base text-primary">
            {{ entropy.toFixed(3) }} nats
            <span class="text-[11px] text-muted-foreground">
              ({{ ((entropy / maxEntropy) * 100).toFixed(0) }}% of max ln 2)
            </span>
          </div>
        </div>
      </div>

      <svg
        class="mx-auto block w-full max-w-80"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="Binary entropy curve H(p) peaking at p = 0.5 with value ln 2 and dropping to 0 at p = 0 and p = 1."
      >
        <line :x1="PAD_X" :y1="BASE_Y" :x2="WIDTH - PAD_X" :y2="BASE_Y" stroke="#deddd5" stroke-width="1" />
        <line
          :x1="mapX(0.5)" :y1="PAD_TOP" :x2="mapX(0.5)" :y2="BASE_Y"
          stroke="#deddd5" stroke-dasharray="3 3" stroke-width="1"
        />
        <path :d="curvePath" fill="none" stroke="#292b28" stroke-width="2" />
        <circle :cx="mapX(p)" :cy="mapY(entropy)" r="5" fill="#b8512c" />
        <text :x="PAD_X" y="102" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#6a6b63">0</text>
        <text :x="mapX(0.5)" y="102" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#6a6b63">0.5</text>
        <text :x="WIDTH - PAD_X" y="102" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#6a6b63">1</text>
        <text :x="mapX(0.5)" y="11" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="#6a6b63">ln 2</text>
      </svg>
    </div>

    <p class="mt-3 text-xs leading-relaxed text-muted-foreground">
      When p = 0 or p = 1 the outcome is certain and entropy is 0. Entropy reaches its
      maximum ln 2 ≈ 0.693 when the coin is fair (p = 0.5). The same formula extends
      directly to a probability distribution over spanning trees.
    </p>
  </div>
</template>

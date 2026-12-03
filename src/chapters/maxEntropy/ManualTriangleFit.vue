<script setup lang="ts">
import { RotateCcw, Sparkles } from '@lucide/vue'
import { computed, ref } from 'vue'
import { fitMaxEntropyMarginals, type TargetEdge } from '@/algorithms/maxEntropy'
import { effectiveResistances } from '@/algorithms/resistance'
import type { WeightedEdge } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive manual tuning on the unit triangle A-B-C with prescribed target
 * marginals (0.80, 0.70, 0.50) summing to 2.00 = n - 1. Readers adjust the
 * three conductances by hand and experience the coupling before introducing
 * automatic optimization.
 */
const TARGETS: TargetEdge[] = [
  { u: 0, v: 1, target: 0.80 }, // A-B
  { u: 1, v: 2, target: 0.70 }, // B-C
  { u: 0, v: 2, target: 0.50 }, // A-C
]
const EDGE_NAMES = ['A-B', 'B-C', 'A-C'] as const

const POS = [
  { label: 'A', x: 66, y: 148 },
  { label: 'B', x: 160, y: 38 },
  { label: 'C', x: 254, y: 148 },
] as const

const optimalFit = fitMaxEntropyMarginals(3, TARGETS, { method: 'multiplicative', stepSize: 0.7 })

const weights = ref([1.0, 1.0, 1.0])

const weightedEdges = computed<WeightedEdge[]>(() =>
  TARGETS.map((t, i) => ({ u: t.u, v: t.v, weight: weights.value[i]! })))

const current = computed(() => effectiveResistances(3, weightedEdges.value))

const maxError = computed(() =>
  Math.max(...current.value.map((e, i) => Math.abs(e.probability - TARGETS[i]!.target))))

function setWeight(idx: number, val: number[]): void {
  const next = val[0]
  if (next !== undefined) {
    weights.value = weights.value.map((w, i) => (i === idx ? next : w))
  }
}

function snapToOptimum(): void {
  weights.value = optimalFit.finalEdges.map(e => Number(e.weight.toFixed(2)))
}

function resetWeights(): void {
  weights.value = [1.0, 1.0, 1.0]
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Manual conductance tuning on a triangle">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 21</span>
      <span>THE INVERSE PROBLEM, BY HAND</span>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-3 rounded-md border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
      <span><strong class="text-foreground">Chapter 08 (forward):</strong> <MathExpression expr="\lambda \mapsto q(\lambda) = \lambda R_{\mathrm{eff}}" /></span>
      <span class="hidden sm:inline">|</span>
      <span><strong class="text-primary">Chapter 09 (inverse):</strong> target <MathExpression expr="p \mapsto" /> find <MathExpression expr="\lambda^*" /> with <MathExpression expr="q(\lambda^*) = p" /></span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" @click="snapToOptimum">
        <Sparkles class="size-3.5" aria-hidden="true" />
        Snap to optimum
      </Button>
      <Button variant="outline" size="sm" @click="resetWeights">
        <RotateCcw class="size-3.5" aria-hidden="true" />
        Reset (<MathExpression expr="\lambda = 1" />)
      </Button>
      <span class="font-mono text-xs" :class="maxError < 0.01 ? 'text-foreground' : 'text-primary'">
        <MathExpression expr="\max |q - p| =" /> {{ maxError.toFixed(3) }}
      </span>
    </div>

    <div class="mt-4 grid items-center gap-6 sm:grid-cols-[1fr_1.15fr]">
      <svg
        class="mx-auto block w-full max-w-80"
        viewBox="0 0 320 184"
        role="img"
        aria-label="Triangle A, B, C with target edge probabilities 0.80, 0.70, and 0.50.
          Adjusting one conductance slider changes all three Kirchhoff inclusion probabilities."
      >
        <g v-for="(edge, idx) in current" :key="EDGE_NAMES[idx]">
          <line
            :x1="POS[edge.u]!.x" :y1="POS[edge.u]!.y"
            :x2="POS[edge.v]!.x" :y2="POS[edge.v]!.y"
            :stroke="Math.abs(edge.probability - TARGETS[idx]!.target) < 0.015 ? '#292b28' : '#b8512c'"
            :stroke-width="1.5 + 2.8 * edge.probability"
            stroke-linecap="round"
          />
          <text
            :x="(POS[edge.u]!.x + POS[edge.v]!.x) / 2 + (idx === 0 ? -24 : idx === 1 ? 24 : 0)"
            :y="(POS[edge.u]!.y + POS[edge.v]!.y) / 2 + (idx === 2 ? 18 : -6)"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="10"
            :fill="Math.abs(edge.probability - TARGETS[idx]!.target) < 0.015 ? '#6a6b63' : '#b8512c'"
          >
            {{ edge.probability.toFixed(2) }} / {{ TARGETS[idx]!.target.toFixed(2) }}
          </text>
        </g>

        <g v-for="p in POS" :key="p.label">
          <circle :cx="p.x" :cy="p.y" r="12" fill="#f7f6f2" stroke="#292b28" stroke-width="1.6" />
          <text :x="p.x" :y="p.y + 4" text-anchor="middle" font-size="11.5" font-weight="600" fill="#292b28">
            {{ p.label }}
          </text>
        </g>
      </svg>

      <div class="flex flex-col gap-3.5">
        <div v-for="(name, idx) in EDGE_NAMES" :key="name" class="flex flex-col gap-1.5">
          <div class="flex items-baseline justify-between text-xs">
            <span class="font-medium text-foreground">
              Edge {{ name }}
              <span class="ml-1 font-mono text-muted-foreground">λ = {{ weights[idx]!.toFixed(2) }}</span>
            </span>
            <span class="font-mono text-[11px]">
              q = <strong :class="Math.abs(current[idx]!.probability - TARGETS[idx]!.target) < 0.015 ? 'text-foreground' : 'text-primary'">{{ current[idx]!.probability.toFixed(3) }}</strong>
              (target {{ TARGETS[idx]!.target.toFixed(2) }})
            </span>
          </div>
          <Slider
            :model-value="[weights[idx]!]"
            :min="0.1"
            :max="5"
            :step="0.05"
            :aria-label="`Conductance of edge ${name}`"
            @update:model-value="setWeight(idx, $event ?? [1])"
          />
        </div>
      </div>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Try matching all three targets (0.80, 0.70, 0.50) by hand. Raising one edge's
      conductance pulls the other two probabilities down, so every adjustment ripples
      across the triangle. On a larger graph, manual tuning is impossible; we need a
      principled optimisation method.
    </p>
  </div>
</template>

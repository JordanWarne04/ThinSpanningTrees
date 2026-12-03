<script lang="ts">
import { evaluateCutConcentration } from '@/algorithms/concentration'
import { effectiveResistances } from '@/algorithms/resistance'
import type { WeightedEdge } from '@/algorithms/thinness'

const DIAMOND_EDGES: WeightedEdge[] = [
  { u: 0, v: 1, weight: 1 }, // A-B
  { u: 1, v: 2, weight: 1 }, // B-C
  { u: 2, v: 3, weight: 1 }, // C-D
  { u: 3, v: 0, weight: 1 }, // D-A
  { u: 1, v: 3, weight: 1 }, // B-D (diagonal)
]

const baseMarginals = effectiveResistances(4, DIAMOND_EDGES)
// Computed once for the fixed unit diamond (2000 Wilson draws, seed 11).
const cutCheck = evaluateCutConcentration(4, DIAMOND_EDGES, DIAMOND_EDGES, [true, true, false, false], 2000, 11)
</script>

<script setup lang="ts">
import { RotateCcw, Zap } from '@lucide/vue'
import { computed, ref } from 'vue'
import { conditionalMarginals } from '@/algorithms/concentration'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive demonstration of Rayleigh monotonicity and negative dependence on
 * the 4-vertex diamond: click any edge f and lower its resistance r_f smoothly
 * down to 0 (short-circuit = contraction G / f) to watch every other edge's
 * inclusion probability drop monotonically.
 */
const POS = [
  { label: 'A', x: 56, y: 102 },
  { label: 'B', x: 160, y: 32 },
  { label: 'C', x: 264, y: 102 },
  { label: 'D', x: 160, y: 172 },
] as const

const forcedIndex = ref(4) // Diagonal B-D initially
// Resistance r_f of the selected edge (0 = short-circuited / conditioned on f in T).
const resistanceSlider = ref([0])
const rf = computed(() => resistanceSlider.value[0] ?? 0)

const marginals = computed(() => {
  if (rf.value <= 1e-6) {
    return conditionalMarginals(4, DIAMOND_EDGES, forcedIndex.value)
  }
  const adjusted = DIAMOND_EDGES.map((e, idx) =>
    idx === forcedIndex.value ? { ...e, weight: 1 / rf.value } : e)
  const current = effectiveResistances(4, adjusted)
  return current.map((entry, idx) => {
    const baseProb = baseMarginals[idx]!.probability
    const delta = entry.probability - baseProb
    return {
      u: entry.u,
      v: entry.v,
      weight: entry.weight,
      unconditional: baseProb,
      conditional: entry.probability,
      delta,
      covariance: 0,
      isConditioned: idx === forcedIndex.value,
    }
  })
})

function edgeName(u: number, v: number): string {
  return `${POS[u]!.label}-${POS[v]!.label}`
}

function labelPos(u: number, v: number, idx: number): { x: number, y: number } {
  const mx = (POS[u]!.x + POS[v]!.x) / 2
  const my = (POS[u]!.y + POS[v]!.y) / 2
  if (idx === 0) return { x: mx - 24, y: my - 10 }
  if (idx === 1) return { x: mx + 24, y: my - 10 }
  if (idx === 2) return { x: mx + 24, y: my + 16 }
  if (idx === 3) return { x: mx - 24, y: my + 16 }
  return { x: mx + 30, y: my + 3 }
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Negative dependence and cut concentration on the diamond">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 23</span>
      <span>RAYLEIGH MONOTONICITY AND CUT VARIANCE</span>
    </div>

    <div class="mt-4 grid items-start gap-6 lg:grid-cols-[1.08fr_1fr]">
      <!-- Left: click any edge f and slide its resistance r_f down to 0 -->
      <div class="flex flex-col gap-3">
        <p class="text-xs leading-relaxed text-muted-foreground">
          Click any edge <strong class="text-foreground"><MathExpression expr="f" /></strong> and lower its resistance
          <span class="text-primary"><MathExpression expr="r_f" /></span> toward
          <strong class="text-foreground">0</strong> (short-circuiting
          {{ edgeName(DIAMOND_EDGES[forcedIndex]!.u, DIAMOND_EDGES[forcedIndex]!.v) }}
          = conditioning on <MathExpression expr="f \in T" />). Watch every other edge's
          inclusion probability drop monotonically:
        </p>

        <div class="rounded-md border bg-secondary/40 px-3.5 py-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="font-medium text-foreground">
              Edge {{ edgeName(DIAMOND_EDGES[forcedIndex]!.u, DIAMOND_EDGES[forcedIndex]!.v) }}
              <span class="ml-1 font-mono text-primary">
                <MathExpression expr="r_f =" /> {{ rf === 0 ? '0.00 (contracted)' : rf.toFixed(2) }}
              </span>
            </span>
            <div class="flex items-center gap-1.5">
              <Button variant="outline" size="sm" class="h-7 px-2 text-[11px]" @click="resistanceSlider = [0]">
                <Zap class="size-3" aria-hidden="true" />
                <MathExpression expr="r_f = 0" />
              </Button>
              <Button variant="outline" size="sm" class="h-7 px-2 text-[11px]" @click="resistanceSlider = [1]">
                <RotateCcw class="size-3" aria-hidden="true" />
                <MathExpression expr="r_f = 1" />
              </Button>
            </div>
          </div>
          <Slider
            v-model="resistanceSlider"
            class="mt-2.5 mb-0.5"
            :min="0"
            :max="2"
            :step="0.05"
            aria-label="Resistance of selected edge f"
          />
        </div>

        <svg
          class="mx-auto block w-full max-w-85"
          viewBox="0 0 320 204"
          role="img"
          aria-label="Four-vertex diamond graph. Reducing the resistance of the selected
            edge f toward zero smoothly lowers every other edge's inclusion probability,
            reaching the exact contracted conditional probability at r_f = 0."
        >
          <g
            v-for="(entry, idx) in marginals"
            :key="`${entry.u}-${entry.v}`"
            class="cursor-pointer"
            role="button"
            tabindex="0"
            :aria-pressed="forcedIndex === idx"
            :aria-label="`Condition on edge ${edgeName(entry.u, entry.v)}`"
            @click="forcedIndex = idx"
            @keydown.enter.prevent="forcedIndex = idx"
            @keydown.space.prevent="forcedIndex = idx"
          >
            <line
              :x1="POS[entry.u]!.x" :y1="POS[entry.u]!.y"
              :x2="POS[entry.v]!.x" :y2="POS[entry.v]!.y"
              stroke="transparent"
              stroke-width="18"
            />
            <line
              :x1="POS[entry.u]!.x" :y1="POS[entry.u]!.y"
              :x2="POS[entry.v]!.x" :y2="POS[entry.v]!.y"
              :stroke="entry.isConditioned ? '#b8512c' : '#292b28'"
              :stroke-width="entry.isConditioned ? 3.4 : 1.5 + 2.2 * entry.conditional"
              stroke-linecap="round"
            />
            <text
              :x="labelPos(entry.u, entry.v, idx).x"
              :y="labelPos(entry.u, entry.v, idx).y"
              text-anchor="middle"
              font-family="ui-monospace, monospace"
              font-size="9.5"
              :fill="entry.isConditioned ? '#b8512c' : '#6a6b63'"
              paint-order="stroke"
              stroke="#f7f6f2"
              stroke-width="3"
            >
              {{ entry.isConditioned
                ? (rf === 0 ? '1.00 (forced)' : `${entry.conditional.toFixed(2)}`)
                : `${entry.conditional.toFixed(2)} (${entry.delta >= 0 ? '+' : ''}${entry.delta.toFixed(2)})` }}
            </text>
          </g>

          <g v-for="p in POS" :key="p.label">
            <circle :cx="p.x" :cy="p.y" r="12" fill="#f7f6f2" stroke="#292b28" stroke-width="1.6" />
            <text :x="p.x" :y="p.y + 4" text-anchor="middle" font-size="11.5" font-weight="600" fill="#292b28">
              {{ p.label }}
            </text>
          </g>
        </svg>
      </div>

      <!-- Right: cut-crossing distribution vs independent coin flips on S = {A, B} -->
      <div class="rounded-md border bg-secondary/40 p-4">
        <p class="text-[10px] font-medium tracking-[0.16em] text-muted-foreground">
          CUT S = {A, B}: RANDOM TREE VERSUS INDEPENDENT COINS
        </p>
        <p class="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Both have the exact same edge probabilities (mean {{ cutCheck.expectedCrossings.toFixed(2) }}
          crossings), yet negative covariance pulls the tree's variance strictly below
          independent Bernoulli coin flips:
        </p>

        <div class="mt-3 flex flex-col gap-2.5 text-[11px]">
          <div v-for="row in cutCheck.distribution" :key="row.crossings" class="flex flex-col gap-1">
            <div class="flex items-baseline justify-between font-mono">
              <span class="text-foreground">{{ row.crossings }} crossing{{ row.crossings === 1 ? '' : 's' }}</span>
              <span class="text-muted-foreground">
                tree <strong class="text-primary">{{ (row.treeProb * 100).toFixed(1) }}%</strong>
                / coins {{ (row.independentProb * 100).toFixed(1) }}%
              </span>
            </div>
            <div class="flex flex-col gap-1">
              <div class="h-2 w-full rounded-xs bg-background">
                <div class="h-full rounded-xs bg-primary" :style="{ width: `${(row.treeProb * 100).toFixed(1)}%` }" />
              </div>
              <div class="h-2 w-full rounded-xs bg-background">
                <div class="h-full rounded-xs bg-foreground/45" :style="{ width: `${(row.independentProb * 100).toFixed(1)}%` }" />
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-xs">
          <div>
            <span class="block text-[10px] tracking-[0.14em] text-muted-foreground">TREE VARIANCE</span>
            <span class="font-mono text-sm font-medium text-primary">
              {{ cutCheck.empiricalVariance.toFixed(3) }}
            </span>
          </div>
          <div>
            <span class="block text-[10px] tracking-[0.14em] text-muted-foreground">INDEPENDENT COINS VAR</span>
            <span class="font-mono text-sm font-medium text-foreground">
              {{ cutCheck.independentVariance.toFixed(3) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Left: exact probabilities from the Laplacian as <MathExpression expr="r_f" /> varies
      from 2.00 down to 0.00 (contraction <MathExpression expr="G / f" />). Shifts in
      parentheses are relative to the unit diamond (<MathExpression expr="r_f = 1" />).
      Right: empirical crossings across 2000 Wilson draws (seed 11, terracotta) compared
      with the exact distribution of independent Bernoulli trials with the same edge
      probabilities (grey).
    </p>
  </div>
</template>

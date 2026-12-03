<script setup lang="ts">
import { computed, ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

/**
 * Interactive demonstration of selection vectors (chi_A, chi_B, chi_C) and
 * edge-difference vectors (chi_u - chi_v) acting on the unit triangle's voltage
 * vector phi = (2/3, 1/3, 0)^T.
 */
const PHI = [2 / 3, 1 / 3, 0] as const
const NAMES = ['A', 'B', 'C'] as const

interface VectorPreset {
  id: string
  labelExpr: string
  coords: [number, number, number]
  dotExpr: string
  meaningExpr: string
}

const PRESETS: VectorPreset[] = [
  { id: 'A', labelExpr: '\\chi_A', coords: [1, 0, 0], dotExpr: '\\chi_A^\\top \\phi', meaningExpr: '\\phi_A' },
  { id: 'B', labelExpr: '\\chi_B', coords: [0, 1, 0], dotExpr: '\\chi_B^\\top \\phi', meaningExpr: '\\phi_B' },
  { id: 'C', labelExpr: '\\chi_C', coords: [0, 0, 1], dotExpr: '\\chi_C^\\top \\phi', meaningExpr: '\\phi_C' },
  { id: 'AB', labelExpr: '\\chi_A - \\chi_B', coords: [1, -1, 0], dotExpr: '(\\chi_A - \\chi_B)^\\top \\phi', meaningExpr: '\\phi_A - \\phi_B' },
  { id: 'BC', labelExpr: '\\chi_B - \\chi_C', coords: [0, 1, -1], dotExpr: '(\\chi_B - \\chi_C)^\\top \\phi', meaningExpr: '\\phi_B - \\phi_C' },
  { id: 'AC', labelExpr: '\\chi_A - \\chi_C', coords: [1, 0, -1], dotExpr: '(\\chi_A - \\chi_C)^\\top \\phi', meaningExpr: '\\phi_A - \\phi_C' },
]

const selectedId = ref('AB')
const active = computed(() => PRESETS.find(p => p.id === selectedId.value) ?? PRESETS[0]!)

const dotValue = computed(() =>
  active.value.coords[0] * PHI[0] + active.value.coords[1] * PHI[1] + active.value.coords[2] * PHI[2])

const POS = [
  { x: 46, y: 110 },
  { x: 105, y: 26 },
  { x: 164, y: 110 },
] as const

function coordBadge(c: number): string {
  if (c === 1) return '+1'
  if (c === -1) return '-1'
  return '0'
}
</script>

<template>
  <div class="my-4 rounded-lg border bg-secondary/35 p-4" role="group" aria-label="Selection vector dot-product demonstration">
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="mr-1 text-xs text-muted-foreground">Pick a vector:</span>
      <Button
        v-for="preset in PRESETS"
        :key="preset.id"
        variant="outline"
        size="sm"
        class="h-7 px-2.5 font-mono text-xs"
        :aria-pressed="selectedId === preset.id"
        :class="selectedId === preset.id ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="selectedId = preset.id"
      >
        <MathExpression :expr="preset.labelExpr" />
      </Button>
    </div>

    <div class="mt-4 grid items-center gap-4 sm:grid-cols-[0.85fr_1.15fr]">
      <svg viewBox="0 0 210 132" class="mx-auto block w-full max-w-52" aria-hidden="true">
        <line :x1="POS[0].x" :y1="POS[0].y" :x2="POS[1].x" :y2="POS[1].y" stroke="#d2d0c5" stroke-width="1.6" />
        <line :x1="POS[1].x" :y1="POS[1].y" :x2="POS[2].x" :y2="POS[2].y" stroke="#d2d0c5" stroke-width="1.6" />
        <line :x1="POS[0].x" :y1="POS[0].y" :x2="POS[2].x" :y2="POS[2].y" stroke="#d2d0c5" stroke-width="1.6" />

        <g v-for="(p, i) in POS" :key="NAMES[i]">
          <circle
            :cx="p.x" :cy="p.y" r="13"
            :fill="active.coords[i] === 1 ? '#fdf3ee' : active.coords[i] === -1 ? '#edf2f7' : '#f7f6f2'"
            :stroke="active.coords[i] === 1 ? '#b8512c' : active.coords[i] === -1 ? '#43607a' : '#292b28'"
            :stroke-width="active.coords[i] !== 0 ? 2 : 1.3"
          />
          <text :x="p.x" :y="p.y + 4" text-anchor="middle" font-size="11" font-weight="600" fill="#292b28">
            {{ NAMES[i] }}
          </text>
          <text
            :x="p.x + (i === 0 ? -24 : i === 2 ? 24 : 22)"
            :y="p.y + (i === 1 ? 4 : -10)"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="10"
            font-weight="600"
            :fill="active.coords[i] === 1 ? '#b8512c' : active.coords[i] === -1 ? '#43607a' : '#9a9b93'"
          >{{ coordBadge(active.coords[i]!) }}</text>
        </g>
      </svg>

      <div class="flex flex-col gap-2 text-xs">
        <div class="text-foreground">
          <MathExpression :expr="`${active.labelExpr} = (${active.coords.join(', ')})^\\top`" />
        </div>
        <div class="rounded-md border bg-background px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          <MathExpression :expr="`${active.dotExpr} = (${active.coords[0]})(0.67) + (${active.coords[1]})(0.33) + (${active.coords[2]})(0.00) =`" />
          <strong class="ml-1 font-mono text-primary">{{ dotValue.toFixed(2) }}</strong>
        </div>
        <p class="text-xs text-muted-foreground">
          Extracts <MathExpression :expr="active.meaningExpr" /> from the voltage vector <MathExpression expr="\phi" />.
        </p>
      </div>
    </div>
  </div>
</template>

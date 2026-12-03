<script setup lang="ts">
import { computed, ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

/**
 * Interactive edge-by-edge Laplacian assembly on the unit triangle A-B-C:
 * toggle edges AB, BC, and AC to see each rank-one outer product matrix
 * (chi_u - chi_v)(chi_u - chi_v)^T and their live matrix sum.
 */
interface EdgeMat {
  id: 'AB' | 'BC' | 'AC'
  label: string
  u: number
  v: number
  matrix: number[][]
}

const EDGES: EdgeMat[] = [
  {
    id: 'AB',
    label: 'Edge AB',
    u: 0,
    v: 1,
    matrix: [
      [1, -1, 0],
      [-1, 1, 0],
      [0, 0, 0],
    ],
  },
  {
    id: 'BC',
    label: 'Edge BC',
    u: 1,
    v: 2,
    matrix: [
      [0, 0, 0],
      [0, 1, -1],
      [0, -1, 1],
    ],
  },
  {
    id: 'AC',
    label: 'Edge AC',
    u: 0,
    v: 2,
    matrix: [
      [1, 0, -1],
      [0, 0, 0],
      [-1, 0, 1],
    ],
  },
]

const enabled = ref<Record<'AB' | 'BC' | 'AC', boolean>>({
  AB: true,
  BC: true,
  AC: true,
})

function toggle(id: 'AB' | 'BC' | 'AC'): void {
  enabled.value = { ...enabled.value, [id]: !enabled.value[id] }
}

const sumMatrix = computed(() => {
  const out = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (const edge of EDGES) {
    if (!enabled.value[edge.id]) continue
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        out[r]![c]! += edge.matrix[r]![c]!
      }
    }
  }
  return out
})

const POS = [
  { label: 'A', x: 34, y: 98 },
  { label: 'B', x: 86, y: 22 },
  { label: 'C', x: 138, y: 98 },
] as const
const HEADERS = ['A', 'B', 'C'] as const
</script>

<template>
  <div class="my-4 rounded-lg border bg-secondary/35 p-4" role="group" aria-label="Edge-by-edge triangle Laplacian builder">
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-xs text-muted-foreground">Toggle edges to assemble L:</span>
      <Button
        v-for="edge in EDGES"
        :key="edge.id"
        variant="outline"
        size="sm"
        class="h-7 px-2.5 text-xs"
        :aria-pressed="enabled[edge.id]"
        :class="enabled[edge.id] ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="toggle(edge.id)"
      >
        {{ edge.label }}
      </Button>
    </div>

    <div class="mt-4 grid items-center gap-4 sm:grid-cols-[0.75fr_1.25fr]">
      <svg viewBox="0 0 172 116" class="mx-auto block w-full max-w-44" aria-hidden="true">
        <line
          v-for="edge in EDGES"
          :key="edge.id"
          :x1="POS[edge.u]!.x" :y1="POS[edge.u]!.y"
          :x2="POS[edge.v]!.x" :y2="POS[edge.v]!.y"
          :stroke="enabled[edge.id] ? '#b8512c' : '#dcdad0'"
          :stroke-width="enabled[edge.id] ? 2.6 : 1.2"
          :stroke-dasharray="enabled[edge.id] ? undefined : '3 3'"
        />
        <g v-for="p in POS" :key="p.label">
          <circle :cx="p.x" :cy="p.y" r="11" fill="#f7f6f2" stroke="#292b28" stroke-width="1.4" />
          <text :x="p.x" :y="p.y + 4" text-anchor="middle" font-size="10.5" font-weight="600" fill="#292b28">
            {{ p.label }}
          </text>
        </g>
      </svg>

      <div class="flex flex-col gap-2">
        <p class="text-[10px] font-medium tracking-[0.16em] text-muted-foreground">
          ASSEMBLED MATRIX SUM <MathExpression expr="L = \sum_e L_e" />
        </p>
        <table class="w-full max-w-52 border-collapse text-center font-mono text-xs">
          <thead>
            <tr class="text-[10px] text-muted-foreground">
              <th class="py-1" />
              <th v-for="h in HEADERS" :key="h" class="py-1 font-normal">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, r) in sumMatrix" :key="HEADERS[r]" class="border-t">
              <th class="py-1 pr-2 text-left text-[10px] font-normal text-muted-foreground">{{ HEADERS[r] }}</th>
              <td
                v-for="(val, c) in row"
                :key="c"
                class="py-1.5"
                :class="r === c && val > 0 ? 'font-semibold text-primary' : val < 0 ? 'text-foreground' : 'text-muted-foreground/60'"
              >
                {{ val > 0 && r !== c ? `+${val}` : val }}
              </td>
            </tr>
          </tbody>
        </table>
        <p class="text-[11px] text-muted-foreground">
          Each active edge adds +1 to both of its diagonal entries and -1 to its two symmetric
          off-diagonal entries.
        </p>
      </div>
    </div>
  </div>
</template>

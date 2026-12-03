<script setup lang="ts">
import { computed, ref } from 'vue'
import { electricalFlow } from '@/algorithms/resistance'
import type { WeightedEdge } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive voltage-offset illustration on the unit triangle A-B-C with +1
 * injected at A and -1 extracted at C. All potentials and currents are computed
 * from electricalFlow() so nothing is hardcoded.
 */
const TRIANGLE_EDGES: WeightedEdge[] = [
  { u: 0, v: 1, weight: 1 }, // A-B
  { u: 1, v: 2, weight: 1 }, // B-C
  { u: 0, v: 2, weight: 1 }, // A-C
]

const POS = [
  { label: 'A', x: 76, y: 156 },
  { label: 'B', x: 180, y: 42 },
  { label: 'C', x: 284, y: 156 },
] as const

const baseFlow = electricalFlow(3, TRIANGLE_EDGES, 0, 2)

// Offset c added to every vertex potential (0 grounds C at 0; -1/3 gives zero-mean).
const offset = ref([0])
const c = computed(() => offset.value[0] ?? 0)

const shiftedPotentials = computed(() => baseFlow.potentials.map(p => p + c.value))
const meanPotential = computed(() =>
  shiftedPotentials.value.reduce((sum, p) => sum + p, 0) / 3)

const R = 13

function trimmedArrow(fromIdx: number, toIdx: number) {
  const a = POS[fromIdx]!
  const b = POS[toIdx]!
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  return {
    x1: a.x + (dx / len) * (R + 2),
    y1: a.y + (dy / len) * (R + 2),
    x2: b.x - (dx / len) * (R + 7),
    y2: b.y - (dy / len) * (R + 7),
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
  }
}

function setZeroMean(): void {
  const meanBase = baseFlow.potentials.reduce((s, p) => s + p, 0) / 3
  offset.value = [Number((-meanBase).toFixed(2))]
}

function setGroundC(): void {
  offset.value = [0]
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive voltage offset on the unit triangle">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 16</span>
      <span>SHIFTING THE VOLTAGE REFERENCE</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" @click="setGroundC">
        Ground C (<MathExpression expr="\phi_C = 0" />)
      </Button>
      <Button variant="outline" size="sm" @click="setZeroMean">
        Zero-mean (pseudoinverse)
      </Button>
      <span class="font-mono text-xs text-muted-foreground">
        offset c = {{ c >= 0 ? `+${c.toFixed(2)}` : c.toFixed(2) }}
      </span>
    </div>

    <div class="mt-3">
      <Slider
        v-model="offset"
        :min="-2"
        :max="3"
        :step="0.05"
        aria-label="Constant voltage offset c"
      />
    </div>

    <div class="mt-4 grid items-center gap-6 sm:grid-cols-[1.15fr_1fr]">
      <svg
        class="mx-auto block w-full max-w-95"
        viewBox="0 0 360 206"
        role="img"
        aria-label="Unit triangle A, B, C with +1 current injected at A and -1 extracted at C.
          Shifting all vertex voltages by a constant c leaves every voltage difference and every
          edge current completely unchanged."
      >
        <defs>
          <marker
            id="tri-arrow-accent" viewBox="0 0 10 10" refX="7" refY="5"
            markerWidth="5.5" markerHeight="5.5" orient="auto"
          >
            <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
          </marker>
          <marker
            id="tri-arrow-dark" viewBox="0 0 10 10" refX="7" refY="5"
            markerWidth="5.5" markerHeight="5.5" orient="auto"
          >
            <path d="M0 1 L9 5 L0 9 z" fill="#292b28" />
          </marker>
        </defs>

        <!-- Directed current arrows (invariant under offset c) -->
        <g v-for="(edge, idx) in baseFlow.edgeCurrents" :key="idx">
          <line
            :x1="trimmedArrow(edge.from, edge.to).x1"
            :y1="trimmedArrow(edge.from, edge.to).y1"
            :x2="trimmedArrow(edge.from, edge.to).x2"
            :y2="trimmedArrow(edge.from, edge.to).y2"
            :stroke="idx === 2 ? '#b8512c' : '#292b28'"
            :stroke-width="1.5 + 2.2 * edge.current"
            :marker-end="idx === 2 ? 'url(#tri-arrow-accent)' : 'url(#tri-arrow-dark)'"
          />
          <text
            :x="trimmedArrow(edge.from, edge.to).mx + (idx === 0 ? -18 : idx === 1 ? 18 : 0)"
            :y="trimmedArrow(edge.from, edge.to).my + (idx === 2 ? 16 : -6)"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="10"
            :fill="idx === 2 ? '#b8512c' : '#6a6b63'"
          >I = {{ edge.current.toFixed(2) }}</text>
        </g>

        <!-- Vertices and shifted potentials -->
        <g v-for="(p, i) in POS" :key="p.label">
          <circle
            :cx="p.x" :cy="p.y" :r="R"
            :fill="i === 0 ? '#fdf3ee' : '#f7f6f2'"
            :stroke="i === 0 || i === 2 ? '#b8512c' : '#292b28'"
            stroke-width="1.8"
          />
          <text :x="p.x" :y="p.y + 4" text-anchor="middle" font-size="12" font-weight="600" fill="#292b28">
            {{ p.label }}
          </text>
          <text
            :x="p.x"
            :y="i === 1 ? p.y - 19 : p.y + 27"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="10.5"
            fill="#b8512c"
          >φ_{{ p.label }} = {{ shiftedPotentials[i]!.toFixed(2) }}</text>
        </g>

        <text x="36" y="160" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="#b8512c">+1</text>
        <text x="308" y="160" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="#292b28">-1</text>
      </svg>

      <dl class="flex flex-col gap-3 text-xs">
        <div class="rounded-md border bg-secondary/40 px-3 py-2">
          <dt class="text-[10px] tracking-[0.14em] text-muted-foreground">
            VOLTAGE DROP <MathExpression expr="\phi_A - \phi_C" />
          </dt>
          <dd class="mt-0.5 font-mono text-base text-primary">
            {{ (shiftedPotentials[0]! - shiftedPotentials[2]!).toFixed(3) }}
            <span class="text-[11px] text-muted-foreground">(unchanged)</span>
          </dd>
        </div>
        <div class="rounded-md border bg-secondary/40 px-3 py-2">
          <dt class="text-[10px] tracking-[0.14em] text-muted-foreground">EDGE CURRENTS (AC, AB, BC)</dt>
          <dd class="mt-0.5 font-mono text-sm text-foreground">
            {{ baseFlow.edgeCurrents[2]!.current.toFixed(2) }},
            {{ baseFlow.edgeCurrents[0]!.current.toFixed(2) }},
            {{ baseFlow.edgeCurrents[1]!.current.toFixed(2) }}
          </dd>
        </div>
        <div class="rounded-md border bg-secondary/40 px-3 py-2">
          <dt class="text-[10px] tracking-[0.14em] text-muted-foreground">
            MEAN POTENTIAL <MathExpression expr="(\phi_A + \phi_B + \phi_C)/3" />
          </dt>
          <dd class="mt-0.5 font-mono text-sm text-foreground">
            {{ meanPotential.toFixed(2) }}
          </dd>
        </div>
      </dl>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Drag the offset slider: every vertex voltage shifts by c, yet every voltage
      difference and every edge current stays frozen. That freedom to add any constant
      c to all vertices is precisely why the Laplacian has the constant vector 1 in its
      nullspace.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

/**
 * Interactive educational illustration of laminar families and laminar cost
 * decomposition. All boundary crossings and arc-cost sums are computed from
 * the vertex sets and dual weights below.
 */
interface LaminarSet {
  id: string
  name: string
  members: number[]
  /** Dual weight y_S > 0 charged whenever an arc crosses the boundary of S. */
  dualWeight: number
}

const CITIES = [
  { id: 0, label: 'A', x: 82, y: 84 },
  { id: 1, label: 'B', x: 144, y: 126 },
  { id: 2, label: 'C', x: 222, y: 92 },
  { id: 3, label: 'D', x: 294, y: 132 },
  { id: 4, label: 'E', x: 374, y: 78 },
  { id: 5, label: 'F', x: 404, y: 142 },
] as const

// Nested laminar family: S1 = {A, B} inside S2 = {A, B, C, D}, disjoint from S3 = {E, F}.
const LAMINAR_SETS: LaminarSet[] = [
  { id: 'S1', name: 'S₁ = {A, B}', members: [0, 1], dualWeight: 4 },
  { id: 'S2', name: 'S₂ = {A, B, C, D}', members: [0, 1, 2, 3], dualWeight: 7 },
  { id: 'S3', name: 'S₃ = {E, F}', members: [4, 5], dualWeight: 5 },
]

const PRESET_ARCS: { u: number, v: number, label: string }[] = [
  { u: 0, v: 1, label: 'A → B (inside S₁)' },
  { u: 0, v: 2, label: 'A → C (exits S₁)' },
  { u: 2, v: 4, label: 'C → E (exits S₂, enters S₃)' },
  { u: 0, v: 5, label: 'A → F (exits S₁, S₂; enters S₃)' },
]

const mode = ref<'families' | 'costs'>('costs')
const selectedArc = ref<{ u: number, v: number }>({ u: 0, v: 5 })
const pickStart = ref<number | null>(null)

function onCityClick(cityId: number): void {
  if (mode.value !== 'costs') {
    return
  }
  if (pickStart.value === null) {
    pickStart.value = cityId
  }
  else if (pickStart.value === cityId) {
    pickStart.value = null
  }
  else {
    selectedArc.value = { u: pickStart.value, v: cityId }
    pickStart.value = null
  }
}

const crossedSets = computed(() => {
  const { u, v } = selectedArc.value
  return LAMINAR_SETS.map((set) => {
    const uIn = set.members.includes(u)
    const vIn = set.members.includes(v)
    const direction = uIn && !vIn ? 'exits' : !uIn && vIn ? 'enters' : null
    return { ...set, direction, crossed: direction !== null }
  })
})

const totalLaminarCost = computed(() =>
  crossedSets.value.reduce((sum, s) => sum + (s.crossed ? s.dualWeight : 0), 0))

const arcGeometry = computed(() => {
  const a = CITIES[selectedArc.value.u]!
  const b = CITIES[selectedArc.value.v]!
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.max(1, Math.hypot(dx, dy))
  const r = 13
  return {
    x1: a.x + (dx / len) * (r + 2),
    y1: a.y + (dy / len) * (r + 2),
    x2: b.x - (dx / len) * (r + 7),
    y2: b.y - (dy / len) * (r + 7),
  }
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive laminar families and cost decomposition">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 33</span>
      <span>LAMINAR FAMILIES AND BOUNDARY COSTS</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'families'"
        :class="mode === 'families' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="mode = 'families'"
      >
        Crossing vs. laminar
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'costs'"
        :class="mode === 'costs' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="mode = 'costs'"
      >
        Laminar cost decomposition
      </Button>
    </div>

    <!-- View 1: Crossing vs. Nested (Laminar) -->
    <template v-if="mode === 'families'">
      <div class="mt-4 grid gap-6 sm:grid-cols-2">
        <div class="flex flex-col gap-2">
          <svg viewBox="0 0 260 156" class="block w-full rounded-md border bg-secondary/30" aria-hidden="true">
            <ellipse cx="102" cy="78" rx="64" ry="44" fill="#b8512c" fill-opacity="0.08" stroke="#b8512c" stroke-width="1.5" stroke-dasharray="4 3" />
            <ellipse cx="158" cy="78" rx="64" ry="44" fill="#43607a" fill-opacity="0.08" stroke="#43607a" stroke-width="1.5" stroke-dasharray="4 3" />
            <circle cx="72" cy="78" r="6" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="130" cy="64" r="6" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="130" cy="94" r="6" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="188" cy="78" r="6" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <text x="58" y="42" font-size="11" font-style="italic" fill="#b8512c">A</text>
            <text x="196" y="42" font-size="11" font-style="italic" fill="#43607a">B</text>
          </svg>
          <p class="text-xs leading-relaxed text-muted-foreground">
            <strong class="text-foreground">Crossing sets:</strong> A and B overlap without
            either containing the other. Arbitrary cuts can tangle into exponentially many
            overlapping regions.
          </p>
        </div>

        <div class="flex flex-col gap-2">
          <svg viewBox="0 0 260 156" class="block w-full rounded-md border bg-secondary/30" aria-hidden="true">
            <ellipse cx="96" cy="78" rx="74" ry="52" fill="#43607a" fill-opacity="0.07" stroke="#43607a" stroke-width="1.5" />
            <ellipse cx="74" cy="78" rx="38" ry="30" fill="#b8512c" fill-opacity="0.10" stroke="#b8512c" stroke-width="1.5" />
            <ellipse cx="212" cy="78" rx="32" ry="42" fill="#292b28" fill-opacity="0.06" stroke="#292b28" stroke-width="1.5" />
            <circle cx="62" cy="72" r="5.5" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="86" cy="86" r="5.5" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="140" cy="78" r="5.5" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="212" cy="62" r="5.5" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <circle cx="212" cy="94" r="5.5" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
            <text x="58" y="42" font-size="10.5" font-style="italic" fill="#43607a">S₂</text>
            <text x="64" y="60" font-size="10" font-style="italic" fill="#b8512c">S₁</text>
            <text x="206" y="46" font-size="10.5" font-style="italic" fill="#292b28">S₃</text>
          </svg>
          <p class="text-xs leading-relaxed text-muted-foreground">
            <strong class="text-primary">Laminar family:</strong> every pair of sets is either
            disjoint or nested (here <MathExpression expr="S_1 \subset S_2" />, disjoint from
            <MathExpression expr="S_3" />). A laminar family on <MathExpression expr="n" />
            vertices has at most <MathExpression expr="2n - 1" /> sets and forms a clean
            hierarchy.
          </p>
        </div>
      </div>
    </template>

    <!-- View 2: Interactive laminar cost decomposition -->
    <template v-else>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span class="text-xs text-muted-foreground">Try an arc (or click two cities):</span>
        <Button
          v-for="preset in PRESET_ARCS"
          :key="preset.label"
          variant="outline"
          size="sm"
          :aria-pressed="selectedArc.u === preset.u && selectedArc.v === preset.v"
          :class="selectedArc.u === preset.u && selectedArc.v === preset.v ? 'border-foreground/40 bg-secondary text-foreground' : ''"
          @click="selectedArc = { u: preset.u, v: preset.v }; pickStart = null"
        >
          {{ preset.label }}
        </Button>
      </div>

      <svg
        class="mx-auto mt-3 block w-full max-w-125"
        viewBox="0 0 470 212"
        role="img"
        aria-label="Six cities inside a laminar family of three nested sets S1, S2, and S3
          with dual weights. Selecting a directed arc highlights every boundary it crosses
          and sums their dual weights."
      >
        <defs>
          <marker
            id="lam-arrow" viewBox="0 0 10 10" refX="7" refY="5"
            markerWidth="5.5" markerHeight="5.5" orient="auto"
          >
            <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
          </marker>
        </defs>

        <!-- S2 = {A, B, C, D} -->
        <ellipse
          cx="188" cy="108" rx="146" ry="82"
          :fill="crossedSets[1]!.crossed ? '#b8512c' : '#43607a'"
          :fill-opacity="crossedSets[1]!.crossed ? 0.07 : 0.04"
          :stroke="crossedSets[1]!.crossed ? '#b8512c' : '#9c9b92'"
          :stroke-width="crossedSets[1]!.crossed ? 2.2 : 1.3"
          stroke-dasharray="5 4"
        />
        <text x="188" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" :fill="crossedSets[1]!.crossed ? '#b8512c' : '#6a6b63'">
          S₂ (y = {{ LAMINAR_SETS[1]!.dualWeight }})
        </text>

        <!-- S1 = {A, B} -->
        <ellipse
          cx="114" cy="106" rx="60" ry="48"
          :fill="crossedSets[0]!.crossed ? '#b8512c' : '#292b28'"
          :fill-opacity="crossedSets[0]!.crossed ? 0.09 : 0.04"
          :stroke="crossedSets[0]!.crossed ? '#b8512c' : '#9c9b92'"
          :stroke-width="crossedSets[0]!.crossed ? 2.2 : 1.3"
        />
        <text x="114" y="148" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" :fill="crossedSets[0]!.crossed ? '#b8512c' : '#6a6b63'">
          S₁ (y = {{ LAMINAR_SETS[0]!.dualWeight }})
        </text>

        <!-- S3 = {E, F} -->
        <ellipse
          cx="390" cy="110" rx="56" ry="66"
          :fill="crossedSets[2]!.crossed ? '#b8512c' : '#292b28'"
          :fill-opacity="crossedSets[2]!.crossed ? 0.08 : 0.04"
          :stroke="crossedSets[2]!.crossed ? '#b8512c' : '#9c9b92'"
          :stroke-width="crossedSets[2]!.crossed ? 2.2 : 1.3"
        />
        <text x="390" y="168" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" :fill="crossedSets[2]!.crossed ? '#b8512c' : '#6a6b63'">
          S₃ (y = {{ LAMINAR_SETS[2]!.dualWeight }})
        </text>

        <!-- Selected directed arc -->
        <line
          v-bind="arcGeometry"
          stroke="#b8512c"
          stroke-width="2.6"
          marker-end="url(#lam-arrow)"
        />

        <!-- Clickable cities -->
        <g
          v-for="city in CITIES"
          :key="city.id"
          class="cursor-pointer"
          role="button"
          tabindex="0"
          :aria-label="`City ${city.label}`"
          @click="onCityClick(city.id)"
          @keydown.enter.prevent="onCityClick(city.id)"
          @keydown.space.prevent="onCityClick(city.id)"
        >
          <circle
            v-if="pickStart === city.id"
            :cx="city.x" :cy="city.y" r="18"
            fill="none" stroke="#b8512c" stroke-width="1.8" stroke-dasharray="3 2"
          />
          <circle
            :cx="city.x" :cy="city.y" r="13"
            :fill="city.id === selectedArc.u || city.id === selectedArc.v ? '#fdf3ee' : '#f7f6f2'"
            :stroke="city.id === selectedArc.u || city.id === selectedArc.v ? '#b8512c' : '#292b28'"
            stroke-width="1.6"
          />
          <text
            :x="city.x" :y="city.y + 4"
            text-anchor="middle" font-size="11.5" font-weight="600" fill="#292b28"
          >{{ city.label }}</text>
        </g>
      </svg>

      <div class="mt-3 rounded-md border bg-secondary/40 px-4 py-3 text-xs">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <span class="font-medium text-foreground">
            Arc <strong class="font-mono text-primary">{{ CITIES[selectedArc.u]!.label }} → {{ CITIES[selectedArc.v]!.label }}</strong>
            <span v-if="pickStart !== null" class="ml-2 text-muted-foreground">
              (start {{ CITIES[pickStart]!.label }} selected; click destination)
            </span>
          </span>
          <span class="font-mono text-sm font-medium text-primary">
            laminar cost = {{ totalLaminarCost }}
          </span>
        </div>
        <div class="mt-2 flex flex-wrap gap-2 text-[11px]">
          <span
            v-for="s in crossedSets"
            :key="s.id"
            class="rounded-sm border px-2 py-0.5 font-mono"
            :class="s.crossed ? 'border-primary/40 bg-primary/10 text-primary' : 'bg-background text-muted-foreground'"
          >
            {{ s.id }}: {{ s.crossed ? `${s.direction} (+${s.dualWeight})` : 'not crossed (+0)' }}
          </span>
        </div>
      </div>

      <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
        Simplified educational illustration: in a laminarly weighted instance, an arc's
        cost is determined by the dual weights <MathExpression expr="y_S" /> of the nested
        boundaries it crosses (in the full STV reduction, vertex potentials and
        complementary slackness relate this directly to the Held-Karp LP dual).
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

/**
 * Simplified educational illustration of a vertebrate pair:
 *   1. Backbone subtour B (terracotta) crosses every non-singleton laminar set
 *      S1, S2, S3 without visiting every individual vertex (D and F are skipped).
 *   2. Subtour Partition Cover adds cheap, degree-balanced local subtours (dark
 *      dashed) covering the skipped vertices and touching the backbone so the
 *      union is a connected Eulerian multigraph ready for shortcutting.
 */
const view = ref<'backbone' | 'cover'>('backbone')

const CITIES = [
  { label: 'A', x: 82, y: 84, onBackbone: true },
  { label: 'B', x: 144, y: 126, onBackbone: true },
  { label: 'C', x: 222, y: 92, onBackbone: true },
  { label: 'D', x: 294, y: 132, onBackbone: false },
  { label: 'E', x: 374, y: 78, onBackbone: true },
  { label: 'F', x: 404, y: 142, onBackbone: false },
] as const

function arrowSegment(u: number, v: number, bow = 0) {
  const a = CITIES[u]!
  const b = CITIES[v]!
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.max(1, Math.hypot(dx, dy))
  const r = 13
  const sx = a.x + (dx / len) * (r + 1)
  const sy = a.y + (dy / len) * (r + 1)
  const ex = b.x - (dx / len) * (r + 6)
  const ey = b.y - (dy / len) * (r + 6)
  const cx = (sx + ex) / 2 - (dy / len) * bow
  const cy = (sy + ey) / 2 + (dx / len) * bow
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`
}

// Backbone subtour: A -> C -> E -> B -> A (crosses S1, S2, S3; skips D and F).
const BACKBONE_ARCS: [number, number, number][] = [
  [0, 2, -16],
  [2, 4, -18],
  [4, 1, 24],
  [1, 0, -10],
]

// Local balanced subtours covering skipped vertices D and F and linking to the backbone.
const LOCAL_SUBTOURS: [number, number, number][] = [
  [2, 3, -12],
  [3, 2, -12],
  [4, 5, -14],
  [5, 4, -14],
]
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Vertebrate pair backbone and local subtour patching">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 34</span>
      <span>THE BACKBONE AND LOCAL SUBTOURS</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="view === 'backbone'"
        :class="view === 'backbone' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="view = 'backbone'"
      >
        1. Backbone subtour B
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="view === 'cover'"
        :class="view === 'cover' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="view = 'cover'"
      >
        2. Add local subtours
      </Button>
    </div>

    <svg
      class="mx-auto mt-3 block w-full max-w-125"
      viewBox="0 0 470 212"
      role="img"
      aria-label="Six cities in nested clusters S1, S2, and S3. The terracotta backbone
        subtour crosses every cluster while skipping D and F; toggling the second view
        adds balanced local subtours covering D and F to form one connected Eulerian walk."
    >
      <defs>
        <marker
          id="bb-arrow-accent" viewBox="0 0 10 10" refX="7" refY="5"
          markerWidth="5.5" markerHeight="5.5" orient="auto"
        >
          <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
        </marker>
        <marker
          id="bb-arrow-dark" viewBox="0 0 10 10" refX="7" refY="5"
          markerWidth="5.5" markerHeight="5.5" orient="auto"
        >
          <path d="M0 1 L9 5 L0 9 z" fill="#292b28" />
        </marker>
      </defs>

      <!-- Laminar clusters -->
      <ellipse cx="188" cy="108" rx="146" ry="82" fill="#43607a" fill-opacity="0.04" stroke="#b8b7ae" stroke-width="1.2" stroke-dasharray="5 4" />
      <ellipse cx="114" cy="106" rx="60" ry="48" fill="#292b28" fill-opacity="0.03" stroke="#b8b7ae" stroke-width="1.2" />
      <ellipse cx="390" cy="110" rx="56" ry="66" fill="#292b28" fill-opacity="0.03" stroke="#b8b7ae" stroke-width="1.2" />
      <text x="188" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">S₂</text>
      <text x="114" y="148" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">S₁</text>
      <text x="390" y="168" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">S₃</text>

      <!-- Backbone subtour B (terracotta) -->
      <g fill="none">
        <path
          v-for="([u, v, bow], idx) in BACKBONE_ARCS"
          :key="`bb-${idx}`"
          :d="arrowSegment(u, v, bow)"
          stroke="#b8512c"
          stroke-width="2.5"
          marker-end="url(#bb-arrow-accent)"
        />
      </g>

      <!-- Local balanced subtours (dark dashed) -->
      <g v-if="view === 'cover'" fill="none">
        <path
          v-for="([u, v, bow], idx) in LOCAL_SUBTOURS"
          :key="`lc-${idx}`"
          :d="arrowSegment(u, v, bow)"
          stroke="#292b28"
          stroke-width="2.1"
          stroke-dasharray="5 3"
          marker-end="url(#bb-arrow-dark)"
        />
      </g>

      <!-- Cities -->
      <g v-for="city in CITIES" :key="city.label">
        <circle
          :cx="city.x" :cy="city.y" r="13"
          :fill="city.onBackbone || view === 'cover' ? '#f7f6f2' : '#eeece5'"
          :stroke="city.onBackbone ? '#b8512c' : '#292b28'"
          :stroke-dasharray="!city.onBackbone && view === 'backbone' ? '3 2' : undefined"
          stroke-width="1.6"
        />
        <text
          :x="city.x" :y="city.y + 4"
          text-anchor="middle" font-size="11.5" font-weight="600" fill="#292b28"
        >{{ city.label }}</text>
      </g>
    </svg>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      <template v-if="view === 'backbone'">
        <strong>Backbone subtour <MathExpression expr="B" /> (terracotta):</strong> a
        degree-balanced subtour crossing every non-singleton laminar set
        (<MathExpression expr="S_1, S_2, S_3" />), while leaving individual vertices
        <MathExpression expr="D" /> and <MathExpression expr="F" /> (dashed) unvisited.
      </template>
      <template v-else>
        <strong>Local subtours and merging (dashed):</strong> a Subtour Partition Cover
        partitions vertices outside the backbone into strongly connected sets and finds
        cheap, degree-balanced subtours crossing their boundaries, without requiring
        global connectivity in one step. An additional controlled merging stage connects
        those local components to the backbone into one Eulerian walk. (Simplified
        conceptual diagram, not an execution of the full STV algorithm.)
      </template>
    </p>
  </div>
</template>

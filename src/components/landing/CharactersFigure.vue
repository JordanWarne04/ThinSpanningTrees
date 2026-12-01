<script setup lang="ts">
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { ref } from 'vue'

/**
 * Fixed artwork: the same ten cities connected three ways. Illustrative only,
 * not the output of a computation.
 */
type Point = [number, number]

const vertices = {
  a: [70, 170],
  b: [130, 70],
  c: [255, 45],
  d: [385, 75],
  e: [460, 160],
  f: [420, 260],
  g: [290, 300],
  h: [160, 290],
  i: [95, 235],
  j: [265, 165],
} satisfies Record<string, Point>

type V = keyof typeof vertices
type Edge = [V, V]

const tourOrder: V[] = ['a', 'b', 'c', 'j', 'd', 'e', 'f', 'g', 'h', 'i']
const tourPath = `M ${tourOrder.map(v => vertices[v].join(' ')).join(' L ')} Z`

/** The shadow keeps the ring but hedges around the middle: half direct, half via j. */
const shadowFull: Edge[] = [
  ['a', 'b'], ['b', 'c'], ['d', 'e'], ['e', 'f'],
  ['f', 'g'], ['g', 'h'], ['h', 'i'], ['i', 'a'],
]
const shadowHalf: Edge[] = [['c', 'd'], ['c', 'j'], ['j', 'd']]

const treeEdges: Edge[] = [
  ['a', 'b'], ['b', 'c'], ['c', 'j'], ['j', 'd'], ['d', 'e'],
  ['e', 'f'], ['j', 'g'], ['g', 'h'], ['a', 'i'],
]

const backgroundEdges: Edge[] = [
  ...shadowFull, ...shadowHalf,
  ['b', 'j'], ['e', 'j'], ['h', 'j'], ['f', 'j'], ['i', 'j'],
]

const CHARACTERS = [
  { name: 'THE TOUR', tag: 'what we want' },
  { name: 'THE SHADOW', tag: 'what we can compute' },
  { name: 'THE TREE', tag: 'the bridge between them' },
] as const

const active = ref(0)
const reducedMotion = usePreferredReducedMotion()

const { pause } = useIntervalFn(
  () => {
    active.value = (active.value + 1) % CHARACTERS.length
  },
  4200,
  { immediate: reducedMotion.value !== 'reduce' },
)

/** A manual choice ends the automatic rotation. */
function select(index: number): void {
  active.value = index
  pause()
}

function line(edge: Edge) {
  const [u, v] = edge
  return {
    x1: vertices[u][0],
    y1: vertices[u][1],
    x2: vertices[v][0],
    y2: vertices[v][1],
  }
}

function midpoint(edge: Edge): Point {
  const [u, v] = edge
  return [(vertices[u][0] + vertices[v][0]) / 2, (vertices[u][1] + vertices[v][1]) / 2]
}
</script>

<template>
  <figure class="mx-auto mt-10 w-full max-w-130">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 02</span>
      <span>THE THREE CHARACTERS</span>
    </div>
    <svg
      class="mt-2 block w-full"
      viewBox="0 0 520 345"
      role="img"
      aria-label="Ten cities shown three ways in turn: a tour, a closed loop through every
        city; a fractional shadow, which follows the loop but splits into halves around
        the middle city; and a spanning tree, which connects everything without any loop.
        An illustration, not a computation."
    >
      <g stroke="#e5e4dc" stroke-width="1">
        <line v-for="(edge, k) in backgroundEdges" :key="k" v-bind="line(edge)" />
      </g>

      <g
        class="character-layer"
        :style="{ opacity: active === 0 ? 1 : 0 }"
        fill="none"
        stroke="#292b28"
        stroke-width="2.5"
        stroke-linejoin="round"
      >
        <path :d="tourPath" />
      </g>

      <g class="character-layer" :style="{ opacity: active === 1 ? 1 : 0 }">
        <g stroke="#292b28" stroke-width="2.5" stroke-linecap="round">
          <line v-for="(edge, k) in shadowFull" :key="k" v-bind="line(edge)" />
        </g>
        <g stroke="#b8512c" stroke-width="1.6" stroke-linecap="round">
          <line v-for="(edge, k) in shadowHalf" :key="k" v-bind="line(edge)" />
        </g>
        <g font-family="ui-monospace, monospace" font-size="11" fill="#b8512c" text-anchor="middle">
          <text
            v-for="(edge, k) in shadowHalf"
            :key="k"
            :x="midpoint(edge)[0]"
            :y="midpoint(edge)[1] - 6"
            paint-order="stroke"
            stroke="#f7f6f2"
            stroke-width="3"
          >0.5</text>
        </g>
      </g>

      <g
        class="character-layer"
        :style="{ opacity: active === 2 ? 1 : 0 }"
        stroke="#b8512c"
        stroke-width="2.5"
        stroke-linecap="round"
      >
        <line v-for="(edge, k) in treeEdges" :key="k" v-bind="line(edge)" />
      </g>

      <g>
        <circle
          v-for="([x, y], id) in vertices"
          :key="id"
          :cx="x"
          :cy="y"
          r="5.5"
          fill="#f7f6f2"
          stroke="#292b28"
          stroke-width="1.8"
        />
      </g>
    </svg>

    <div class="mt-4 flex flex-wrap gap-x-10 gap-y-3">
      <button
        v-for="(character, index) in CHARACTERS"
        :key="character.name"
        type="button"
        class="flex flex-col items-start gap-1"
        :aria-pressed="active === index"
        @click="select(index)"
      >
        <span
          class="text-[10px] font-medium tracking-[0.18em] transition-colors"
          :class="active === index ? 'text-primary' : 'text-muted-foreground'"
        >{{ character.name }}</span>
        <span class="text-xs text-muted-foreground">{{ character.tag }}</span>
        <span
          class="h-px w-7 transition-colors"
          :class="active === index ? 'bg-primary' : 'bg-transparent'"
          aria-hidden="true"
        />
      </button>
    </div>
    <figcaption class="mt-3 text-xs text-muted-foreground">
      Ten cities, three ways to connect them. An illustration, not a computation.
    </figcaption>
  </figure>
</template>

<style scoped>
.character-layer {
  transition: opacity 0.7s ease;
}

@media (prefers-reduced-motion: reduce) {
  .character-layer {
    transition: none;
  }
}
</style>

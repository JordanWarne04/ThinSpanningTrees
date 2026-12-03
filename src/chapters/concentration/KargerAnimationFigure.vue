<script setup lang="ts">
import { Pause, Play, RotateCcw, StepForward } from '@lucide/vue'
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { kargerContractionTrace } from '@/algorithms/concentration'
import type { Edge } from '@/algorithms/mst'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

/**
 * Six-vertex graph: two triangles (A-B-C and D-E-F) joined by two bridges
 * (B-D and C-E), so the unique minimum cut has size 2.
 */
const BASE_POS = [
  { label: 'A', x: 58, y: 98 },
  { label: 'B', x: 128, y: 44 },
  { label: 'C', x: 128, y: 152 },
  { label: 'D', x: 232, y: 44 },
  { label: 'E', x: 232, y: 152 },
  { label: 'F', x: 302, y: 98 },
] as const

const BASE_EDGES: Edge[] = [
  [0, 1], [1, 2], [2, 0], // Left triangle
  [3, 4], [4, 5], [5, 3], // Right triangle
  [1, 3], [2, 4],         // Two bridges (min-cut = 2)
]

const seed = ref(3)
const frameIdx = ref(0)
const playing = ref(false)
const reducedMotion = usePreferredReducedMotion()

const trace = computed(() => kargerContractionTrace(6, BASE_EDGES, seed.value))
const frame = computed(() =>
  trace.value.frames[Math.min(frameIdx.value, trace.value.frames.length - 1)]!)

const { pause, resume } = useIntervalFn(
  () => {
    if (frameIdx.value >= trace.value.frames.length - 1) {
      pause()
      playing.value = false
      return
    }
    frameIdx.value += 1
  },
  900,
  { immediate: false },
)

function restart(): void {
  pause()
  playing.value = false
  frameIdx.value = 0
}

function stepForward(): void {
  pause()
  playing.value = false
  if (frameIdx.value < trace.value.frames.length - 1) {
    frameIdx.value += 1
  }
}

function togglePlay(): void {
  if (playing.value) {
    pause()
    playing.value = false
    return
  }
  if (frameIdx.value >= trace.value.frames.length - 1) {
    frameIdx.value = 0
  }
  if (reducedMotion.value === 'reduce') {
    frameIdx.value = trace.value.frames.length - 1
    return
  }
  playing.value = true
  resume()
}

watch(seed, restart)
onBeforeUnmount(pause)

const supernodePositions = computed(() => frame.value.supernodes.map((members) => {
  const x = members.reduce((s, v) => s + BASE_POS[v]!.x, 0) / members.length
  const y = members.reduce((s, v) => s + BASE_POS[v]!.y, 0) / members.length
  const label = members.map(v => BASE_POS[v]!.label).join('')
  return { x, y, label, size: members.length }
}))

/** Group parallel edges between the same pair of supernodes and bow them apart cleanly. */
const drawnEdges = computed(() => {
  const groups = new Map<string, { u: number, v: number, count: number }>()
  for (const { u, v } of frame.value.edges) {
    const a = Math.min(u, v)
    const b = Math.max(u, v)
    const key = `${a}-${b}`
    const existing = groups.get(key)
    if (existing) existing.count += 1
    else groups.set(key, { u: a, v: b, count: 1 })
  }

  const paths: { key: string, d: string, isFinalCut: boolean }[] = []
  const isFinal = frame.value.supernodes.length === 2
  for (const { u, v, count } of groups.values()) {
    const a = supernodePositions.value[u]!
    const b = supernodePositions.value[v]!
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.max(1, Math.hypot(dx, dy))
    const nx = -dy / len
    const ny = dx / len
    for (let k = 0; k < count; k += 1) {
      const offset = count === 1 ? 0 : (k - (count - 1) / 2) * 20
      const cx = (a.x + b.x) / 2 + nx * offset
      const cy = (a.y + b.y) / 2 + ny * offset
      paths.push({
        key: `${u}-${v}-${k}`,
        d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`,
        isFinalCut: isFinal,
      })
    }
  }
  return paths
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Karger random contraction animation">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 25</span>
      <span>KARGER'S RANDOM CONTRACTION</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" @click="togglePlay">
        <Pause v-if="playing" class="size-3.5" aria-hidden="true" />
        <Play v-else class="size-3.5" aria-hidden="true" />
        {{ playing ? 'Pause' : 'Play' }}
      </Button>
      <Button variant="outline" size="sm" :disabled="frameIdx >= trace.frames.length - 1" @click="stepForward">
        <StepForward class="size-3.5" aria-hidden="true" />
        Step
      </Button>
      <Button variant="outline" size="sm" @click="restart">
        <RotateCcw class="size-3.5" aria-hidden="true" />
        Restart
      </Button>
      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
      <span class="text-xs text-muted-foreground">Seed:</span>
      <Button variant="outline" size="sm" :disabled="seed <= 1" aria-label="Previous Karger seed" @click="seed -= 1">
        -
      </Button>
      <span class="min-w-6 text-center font-mono text-xs text-foreground">{{ seed }}</span>
      <Button variant="outline" size="sm" aria-label="Next Karger seed" @click="seed += 1">
        +
      </Button>
      <span class="font-mono text-xs text-muted-foreground">
        Step {{ frame.step }} / {{ trace.frames.length - 1 }}
      </span>
    </div>

    <p class="mt-3 text-xs text-foreground" role="status">
      {{ frame.message }}
    </p>

    <svg
      class="mx-auto mt-2 block w-full max-w-100"
      viewBox="0 0 360 196"
      role="img"
      aria-label="Animation of Karger's random contraction algorithm merging random edges
        on a six-vertex graph until two supernodes and a surviving cut remain."
    >
      <g fill="none" stroke-linecap="round">
        <path
          v-for="edge in drawnEdges"
          :key="edge.key"
          :d="edge.d"
          :stroke="edge.isFinalCut ? '#b8512c' : '#292b28'"
          :stroke-width="edge.isFinalCut ? 2.6 : 1.9"
        />
      </g>

      <g v-for="node in supernodePositions" :key="node.label">
        <circle
          :cx="node.x"
          :cy="node.y"
          :r="12 + (node.size - 1) * 3"
          :fill="frame.supernodes.length === 2 ? '#fdf3ee' : '#f7f6f2'"
          :stroke="frame.supernodes.length === 2 ? '#b8512c' : '#292b28'"
          stroke-width="1.6"
        />
        <text
          :x="node.x"
          :y="node.y + 4"
          text-anchor="middle"
          font-family="ui-monospace, monospace"
          font-size="10.5"
          font-weight="600"
          fill="#292b28"
        >{{ node.label }}</text>
      </g>
    </svg>

    <p class="mt-3 text-xs leading-relaxed text-muted-foreground">
      At each step, pick a surviving edge uniformly at random and merge its endpoints.
      A small cut has few edges, so it is rarely hit during contraction and survives to
      the final two supernodes with probability at least
      <MathExpression expr="1 / \binom{n}{2} \ge 2 / n^2" />. Since different cuts are
      mutually exclusive outcomes, there can be at most <MathExpression expr="\binom{n}{2}" />
      minimum cuts (and at most <MathExpression expr="n^{2k}" /> cuts of size at most
      <MathExpression expr="k" /> times the minimum).
    </p>
  </div>
</template>

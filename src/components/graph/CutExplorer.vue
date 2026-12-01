<script setup lang="ts">
import { Crosshair, Eraser } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import type { Point } from '@/algorithms/instance'
import type { Edge } from '@/algorithms/mst'
import { evaluateCut, worstCut, type WeightedEdge } from '@/algorithms/thinness'
import { Button } from '@/components/ui/button'

const props = defineProps<{
  figureNumber: string
  figureTitle: string
  /** Vertex positions in unit coordinates. */
  points: Point[]
  /** Reference edges with weights (all 1 for the unweighted case). */
  edges: WeightedEdge[]
  /** Spanning trees to compare, in display order. */
  trees: { name: string, edges: Edge[] }[]
  /** Call the reference "shadow mass" instead of counting edges. */
  weighted?: boolean
  initialSelection?: number[]
  caption: string
}>()

const WIDTH = 520
const HEIGHT = 430
const NODE_RADIUS = 13

const selected = ref<boolean[]>(
  props.points.map((_, i) => props.initialSelection?.includes(i) ?? false),
)
const treeIndex = ref(0)

watch(() => props.points, (points) => {
  selected.value = points.map((_, i) => props.initialSelection?.includes(i) ?? false)
  treeIndex.value = 0
})

const tree = computed(() => props.trees[treeIndex.value] ?? props.trees[0]!)

/** Worst cut and thinness per tree, by exhaustive enumeration. */
const worstPerTree = computed(() =>
  props.trees.map(t => worstCut(t.edges, props.edges, props.points.length)))

const selectionSize = computed(() => selected.value.filter(Boolean).length)
const selectionIsProper = computed(() =>
  selectionSize.value > 0 && selectionSize.value < props.points.length)

const currentCut = computed(() => selectionIsProper.value
  ? evaluateCut(tree.value.edges, props.edges, selected.value)
  : null)

function toggle(index: number): void {
  selected.value = selected.value.map((inS, i) => (i === index ? !inS : inS))
}

function clearSelection(): void {
  selected.value = props.points.map(() => false)
}

function showWorstCut(): void {
  selected.value = [...worstPerTree.value[treeIndex.value]!.inS]
}

const scaled = computed(() => props.points.map(p => ({
  x: 30 + p.x * (WIDTH - 60),
  y: 25 + p.y * (HEIGHT - 50),
})))

interface DrawnEdge {
  key: string
  x1: number
  y1: number
  x2: number
  y2: number
  inTree: boolean
  crossing: boolean
  weight: number
  label: { x: number, y: number, text: string } | null
}

const treeEdgeKeys = computed(() => new Set(
  tree.value.edges.map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`)),
))

const drawnEdges = computed<DrawnEdge[]>(() => props.edges.map((edge) => {
  const a = scaled.value[edge.u]!
  const b = scaled.value[edge.v]!
  const key = edge.u < edge.v ? `${edge.u}-${edge.v}` : `${edge.v}-${edge.u}`
  const crossing = selectionIsProper.value && selected.value[edge.u] !== selected.value[edge.v]
  const fractional = props.weighted && edge.weight < 0.999
  return {
    key,
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    inTree: treeEdgeKeys.value.has(key),
    crossing,
    weight: edge.weight,
    label: fractional
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2 - 5,
          text: `${Number(edge.weight.toFixed(2))}`,
        }
      : null,
  }
}))

function edgeStroke(edge: DrawnEdge): { stroke: string, width: number } {
  if (edge.inTree) {
    return edge.crossing
      ? { stroke: '#b8512c', width: 3.2 }
      : { stroke: '#292b28', width: 2.2 }
  }
  return edge.crossing
    ? { stroke: '#a9a89e', width: 1.8 }
    : { stroke: '#e5e4dc', width: 1.1 }
}

function formatRatio(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '∞'
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}
</script>

<template>
  <div class="figure-panel" role="group" :aria-label="`Cut explorer: ${figureTitle.toLowerCase()}`">
    <div class="figure-label" aria-hidden="true">
      <span>{{ figureNumber }}</span>
      <span>{{ figureTitle }}</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Spanning tree to inspect">
      <Button
        v-for="(candidate, index) in trees"
        :key="candidate.name"
        variant="outline"
        size="sm"
        :aria-pressed="treeIndex === index"
        :class="treeIndex === index ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="treeIndex = index"
      >
        {{ candidate.name }}
        <span class="font-mono text-[10px] opacity-70">
          {{ formatRatio(worstPerTree[index]!.ratio) }}
        </span>
      </Button>
      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
      <Button variant="outline" size="sm" @click="showWorstCut">
        <Crosshair class="size-3.5" aria-hidden="true" />
        Worst cut
      </Button>
      <Button variant="outline" size="sm" :disabled="selectionSize === 0" @click="clearSelection">
        <Eraser class="size-3.5" aria-hidden="true" />
        Clear
      </Button>
    </div>

    <svg
      class="mx-auto mt-2 block w-full max-w-130"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-label="`Graph with clickable vertices. Vertices currently in the group S are
        filled. Tree edges crossing the cut are highlighted; ${weighted
        ? 'edge labels show the shadow mass each edge carries'
        : 'every graph edge counts one'}.`"
    >
      <g fill="none" stroke-linecap="round">
        <line
          v-for="edge in drawnEdges"
          :key="edge.key"
          :x1="edge.x1"
          :y1="edge.y1"
          :x2="edge.x2"
          :y2="edge.y2"
          :stroke="edgeStroke(edge).stroke"
          :stroke-width="edgeStroke(edge).width"
        />
      </g>

      <g font-family="ui-monospace, monospace" font-size="10" fill="#6a6b63" text-anchor="middle">
        <text
          v-for="edge in drawnEdges.filter(e => e.label)"
          :key="`label-${edge.key}`"
          :x="edge.label!.x"
          :y="edge.label!.y"
          paint-order="stroke"
          stroke="#f7f6f2"
          stroke-width="3"
        >{{ edge.label!.text }}</text>
      </g>

      <g>
        <g
          v-for="(p, i) in scaled"
          :key="i"
          class="cursor-pointer"
          role="button"
          :aria-pressed="selected[i]"
          :aria-label="`Toggle city ${cityLabel(i)} in the group`"
          tabindex="0"
          @click="toggle(i)"
          @keydown.enter.prevent="toggle(i)"
          @keydown.space.prevent="toggle(i)"
        >
          <circle
            :cx="p.x"
            :cy="p.y"
            :r="NODE_RADIUS"
            :fill="selected[i] ? '#b8512c' : '#f7f6f2'"
            :stroke="selected[i] ? '#b8512c' : '#292b28'"
            stroke-width="1.5"
          />
          <text
            :x="p.x"
            :y="p.y + 4"
            text-anchor="middle"
            font-size="12"
            font-weight="600"
            :fill="selected[i] ? '#f7f6f2' : '#292b28'"
            style="pointer-events: none"
          >{{ cityLabel(i) }}</text>
        </g>
      </g>
    </svg>

    <dl class="stat-grid sm:grid-cols-4">
      <div>
        <dt class="stat-label">TREE EDGES CROSSING</dt>
        <dd class="stat-value">{{ currentCut ? currentCut.treeCrossings : '…' }}</dd>
      </div>
      <div>
        <dt class="stat-label">{{ weighted ? 'SHADOW MASS CROSSING' : 'GRAPH EDGES CROSSING' }}</dt>
        <dd class="stat-value">
          {{ currentCut ? Number(currentCut.mass.toFixed(2)) : '…' }}
        </dd>
      </div>
      <div>
        <dt class="stat-label">THIS CUT'S RATIO</dt>
        <dd class="stat-value">{{ currentCut ? formatRatio(currentCut.ratio) : '…' }}</dd>
      </div>
      <div>
        <dt class="stat-label">THINNESS (WORST CUT)</dt>
        <dd class="stat-value text-primary">
          {{ formatRatio(worstPerTree[treeIndex]!.ratio) }}
        </dd>
      </div>
    </dl>

    <p v-if="!selectionIsProper" class="mt-3 text-xs text-muted-foreground" role="status">
      Click cities to put them in the group S; keep at least one city on each side.
    </p>

    <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
      {{ caption }}
    </p>
  </div>
</template>

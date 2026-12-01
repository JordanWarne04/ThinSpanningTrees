<script setup lang="ts">
import { computed, ref } from 'vue'
import { christofides } from '@/algorithms/christofides'
import { optimalTour } from '@/algorithms/exactTour'
import { euclideanCosts, generateInstance, type Point } from '@/algorithms/instance'
import { Button } from '@/components/ui/button'

const CITY_COUNT = 9
const WIDTH = 520
const HEIGHT = 430
const NODE_RADIUS = 13

const STEPS = [
  { key: 'tree', label: '1. Tree' },
  { key: 'odd', label: '2. Odd corners' },
  { key: 'matching', label: '3. Matching' },
  { key: 'tour', label: '4. Shortcut' },
] as const

const points = ref<Point[]>(generateInstance(CITY_COUNT, 7, { climbPenalty: 0 }).points)
const step = ref(0)

const cost = computed(() => euclideanCosts(points.value))
const result = computed(() => christofides(cost.value))
const best = computed(() => optimalTour(cost.value))
const ratio = computed(() => result.value.tour.cost / best.value.cost)

const scaled = computed(() => points.value.map(p => ({
  x: 30 + p.x * (WIDTH - 60),
  y: 25 + p.y * (HEIGHT - 50),
})))

function linePoints(u: number, v: number) {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}

const backgroundEdges = computed(() => {
  const edges: { key: string, u: number, v: number }[] = []
  for (let u = 0; u < CITY_COUNT; u += 1) {
    for (let v = u + 1; v < CITY_COUNT; v += 1) {
      edges.push({ key: `${u}-${v}`, u, v })
    }
  }
  return edges
})

const tourPath = computed(() => {
  const pts = result.value.tour.order.map(i => scaled.value[i]!)
  return `M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')} Z`
})

/** Direction chevrons at the midpoint of every leg of the final walk. */
const tourArrows = computed(() => result.value.tour.order.map((u, i, order) => {
  const v = order[(i + 1) % order.length]!
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  return {
    key: `${u}-${v}`,
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI,
  }
}))

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

/* Dragging */
const svgElement = ref<SVGSVGElement | null>(null)
const dragging = ref<number | null>(null)

function startDrag(index: number, event: PointerEvent): void {
  dragging.value = index
  ;(event.target as Element).setPointerCapture(event.pointerId)
}

function onDrag(event: PointerEvent): void {
  if (dragging.value === null || !svgElement.value) {
    return
  }
  const rect = svgElement.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width * WIDTH - 30) / (WIDTH - 60)
  const y = ((event.clientY - rect.top) / rect.height * HEIGHT - 25) / (HEIGHT - 50)
  points.value[dragging.value] = {
    x: Math.min(0.98, Math.max(0.02, x)),
    y: Math.min(0.98, Math.max(0.02, y)),
  }
}

function endDrag(): void {
  dragging.value = null
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive Christofides demo">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 07</span>
      <span>FROM TREE TO TOUR</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Recipe step">
      <Button
        v-for="(s, index) in STEPS"
        :key="s.key"
        variant="outline"
        size="sm"
        :aria-pressed="step === index"
        :class="step === index ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="step = index"
      >
        {{ s.label }}
      </Button>
      <span class="text-xs text-muted-foreground">Drag any city to reshape the instance.</span>
    </div>

    <svg
      ref="svgElement"
      class="mx-auto mt-2 block w-full max-w-130 touch-none"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      aria-label="Nine draggable cities with symmetric costs. The current step of the
        Christofides recipe is drawn: the minimum spanning tree, its odd-degree
        vertices, the matching on them, and the shortcut tour."
      @pointermove="onDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
    >
      <g stroke="#e5e4dc" stroke-width="1">
        <line
          v-for="edge in backgroundEdges"
          :key="edge.key"
          v-bind="linePoints(edge.u, edge.v)"
        />
      </g>

      <path
        v-if="step === 3"
        :d="tourPath"
        fill="none"
        stroke="#b8512c"
        stroke-opacity="0.15"
        stroke-width="11"
        stroke-linejoin="round"
      />

      <g stroke="#292b28" stroke-width="2.5" stroke-linecap="round">
        <line
          v-for="[u, v] in result.treeEdges"
          :key="`tree-${u}-${v}`"
          v-bind="linePoints(u, v)"
        />
      </g>

      <g v-if="step >= 2" stroke="#b8512c" stroke-width="2.5" stroke-dasharray="7 5" stroke-linecap="round">
        <line
          v-for="[u, v] in result.matchingEdges"
          :key="`match-${u}-${v}`"
          v-bind="linePoints(u, v)"
        />
      </g>

      <g v-if="step === 1 || step === 2" fill="none" stroke="#b8512c" stroke-opacity="0.45" stroke-width="2">
        <circle
          v-for="vertex in result.oddVertices"
          :key="`odd-${vertex}`"
          :cx="scaled[vertex]!.x"
          :cy="scaled[vertex]!.y"
          :r="NODE_RADIUS + 6"
        />
      </g>

      <g v-if="step === 3" fill="#b8512c" fill-opacity="0.85">
        <path
          v-for="arrow in tourArrows"
          :key="`arrow-${arrow.key}`"
          d="M -5 -3.5 L 5 0 L -5 3.5 Z"
          :transform="`translate(${arrow.x} ${arrow.y}) rotate(${arrow.angle})`"
        />
      </g>

      <g>
        <g
          v-for="(p, i) in scaled"
          :key="i"
          class="cursor-grab active:cursor-grabbing"
          @pointerdown="startDrag(i, $event)"
        >
          <circle :cx="p.x" :cy="p.y" :r="NODE_RADIUS" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
          <text
            :x="p.x" :y="p.y + 4" text-anchor="middle"
            font-size="12" font-weight="600" fill="#292b28"
            style="pointer-events: none"
          >{{ cityLabel(i) }}</text>
        </g>
      </g>
    </svg>

    <dl class="stat-grid sm:grid-cols-4">
      <div>
        <dt class="stat-label">TREE</dt>
        <dd class="stat-value">{{ result.treeCost }}</dd>
      </div>
      <div>
        <dt class="stat-label">MATCHING</dt>
        <dd class="stat-value">{{ step >= 2 ? result.matchingCost : '…' }}</dd>
      </div>
      <div>
        <dt class="stat-label">CHRISTOFIDES TOUR</dt>
        <dd class="stat-value text-primary">{{ step === 3 ? result.tour.cost : '…' }}</dd>
      </div>
      <div>
        <dt class="stat-label">OPTIMAL TOUR</dt>
        <dd class="stat-value">
          {{ best.cost }}
          <span v-if="step === 3" class="text-sm text-muted-foreground">
            (ratio {{ ratio.toFixed(3) }})
          </span>
        </dd>
      </div>
    </dl>

    <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
      Nine cities with symmetric costs: plain distance, the same in both directions.
      Step 1 grows the minimum spanning tree (solid). Step 2 rings the vertices the
      tree leaves with odd degree. Step 3 adds the cheapest perfect matching on them
      (dashed). Step 4 walks the resulting even-degree graph and skips repeated
      cities, giving the soft-band tour; the arrows show the direction of the final
      walk. The guarantee is a ratio of at most 1.5; drag cities around and watch
      how rarely the recipe gets even close to that bad.
    </p>
  </div>
</template>

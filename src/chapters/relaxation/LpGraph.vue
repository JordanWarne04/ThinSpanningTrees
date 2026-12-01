<script setup lang="ts">
import { computed } from 'vue'
import type { Point } from '@/algorithms/instance'
import { isFractional, type ArcValue } from '@/algorithms/heldKarpLp'

const props = defineProps<{
  points: Point[]
  /** cost[u][v] from the current instance, used to label and describe arcs. */
  cost: number[][]
  arcs: ArcValue[] | null
  tour: number[] | null
  showTour: boolean
}>()

const WIDTH = 520
const HEIGHT = 430
const NODE_RADIUS = 13

const scaled = computed(() => props.points.map(p => ({
  x: 30 + p.x * (WIDTH - 60),
  y: 25 + p.y * (HEIGHT - 50),
})))

interface DrawnArc {
  key: string
  path: string
  width: number
  fractional: boolean
  label: { x: number, y: number, text: string }
  description: string
}

/** Control point that makes the arc from u to v bow to the right of travel. */
function arcControl(u: number, v: number): { x: number, y: number } {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy)
  const offset = Math.min(26, 0.18 * length)
  return {
    x: (a.x + b.x) / 2 - (dy / length) * offset,
    y: (a.y + b.y) / 2 + (dx / length) * offset,
  }
}

/** Quadratic arc bowing to the right of travel, trimmed clear of the node circles. */
function arcPath(u: number, v: number): { path: string, mid: { x: number, y: number } } {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  const control = arcControl(u, v)
  const trim = (from: { x: number, y: number }, towards: { x: number, y: number }, amount: number) => {
    const tx = towards.x - from.x
    const ty = towards.y - from.y
    const t = Math.hypot(tx, ty)
    return { x: from.x + (tx / t) * amount, y: from.y + (ty / t) * amount }
  }
  const start = trim(a, control, NODE_RADIUS + 1)
  const end = trim(b, control, NODE_RADIUS + 5)
  return {
    path: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,
    mid: {
      x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
      y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
    },
  }
}

const drawnArcs = computed<DrawnArc[]>(() => (props.arcs ?? []).map((arc) => {
  const { path, mid } = arcPath(arc.u, arc.v)
  const fractional = isFractional(arc.value)
  const cost = props.cost[arc.u]![arc.v]!
  const share = Number(arc.value.toFixed(2))
  return {
    key: `${arc.u}-${arc.v}`,
    path,
    width: 1.2 + 2.2 * arc.value,
    fractional,
    label: {
      x: mid.x,
      y: mid.y - 5,
      text: fractional ? `${share} × ${cost}` : `${cost}`,
    },
    description: `${cityLabel(arc.u)} to ${cityLabel(arc.v)}: cost ${cost}, carries ${share}`,
  }
}))

/** The tour follows the same right-bowing directed curves as the arcs it travels. */
const tourPath = computed(() => {
  if (!props.tour || props.tour.length < 2) {
    return ''
  }
  const order = props.tour
  const first = scaled.value[order[0]!]!
  let path = `M ${first.x} ${first.y}`
  for (let i = 0; i < order.length; i += 1) {
    const u = order[i]!
    const v = order[(i + 1) % order.length]!
    const control = arcControl(u, v)
    const to = scaled.value[v]!
    path += ` Q ${control.x} ${control.y} ${to.x} ${to.y}`
  }
  return path
})

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

/** The instance is complete and directed: two arcs between every pair of cities. */
const backgroundArcs = computed(() => {
  const arcs: { key: string, path: string }[] = []
  for (let u = 0; u < scaled.value.length; u += 1) {
    for (let v = 0; v < scaled.value.length; v += 1) {
      if (u !== v) {
        arcs.push({ key: `${u}-${v}`, path: arcPath(u, v).path })
      }
    }
  }
  return arcs
})
</script>

<template>
  <svg
    class="lp-graph"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    role="img"
    aria-label="Directed graph of the current instance. The instance is complete: every
      pair of cities is joined by two roads, one in each direction, drawn as faint arcs.
      Arcs carrying LP value are drawn in full, with thickness proportional to that value
      and labelled with their cost; fractional arcs are highlighted and also show the
      fraction they carry. The optimal tour can be overlaid as a soft band."
  >
    <defs>
      <marker
        id="lp-arrow-solid" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#292b28" />
      </marker>
      <marker
        id="lp-arrow-frac" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#b8512c" />
      </marker>
      <marker
        id="lp-arrow-faint" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#dddcd3" />
      </marker>
    </defs>

    <g fill="none" stroke="#e5e4dc" stroke-width="0.9">
      <path
        v-for="edge in backgroundArcs"
        :key="edge.key"
        :d="edge.path"
        marker-end="url(#lp-arrow-faint)"
      />
    </g>

    <path
      v-if="showTour && tourPath"
      :d="tourPath"
      fill="none"
      stroke="#b8512c"
      stroke-opacity="0.15"
      stroke-width="11"
      stroke-linejoin="round"
    />

    <g fill="none">
      <path
        v-for="arc in drawnArcs"
        :key="arc.key"
        :d="arc.path"
        :stroke="arc.fractional ? '#b8512c' : '#292b28'"
        :stroke-width="arc.width"
        :marker-end="arc.fractional ? 'url(#lp-arrow-frac)' : 'url(#lp-arrow-solid)'"
      >
        <title>{{ arc.description }}</title>
      </path>
    </g>

    <g font-family="ui-monospace, monospace" font-size="10" text-anchor="middle">
      <text
        v-for="arc in drawnArcs"
        :key="`label-${arc.key}`"
        :x="arc.label.x"
        :y="arc.label.y"
        :fill="arc.fractional ? '#b8512c' : '#6a6b63'"
        paint-order="stroke"
        stroke="#f7f6f2"
        stroke-width="3"
      >{{ arc.label.text }}</text>
    </g>

    <g>
      <g v-for="(p, i) in scaled" :key="i">
        <circle :cx="p.x" :cy="p.y" :r="NODE_RADIUS" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
        <text
          :x="p.x" :y="p.y + 4" text-anchor="middle"
          font-size="12" font-weight="600" fill="#292b28"
        >{{ cityLabel(i) }}</text>
      </g>
    </g>
  </svg>
</template>

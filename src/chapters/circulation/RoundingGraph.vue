<script setup lang="ts">
import { computed } from 'vue'
import type { CirculationArc, OrientedArc, VertexImbalance } from '@/algorithms/circulation'
import { isFractional, type ArcValue } from '@/algorithms/heldKarpLp'
import type { Point } from '@/algorithms/instance'
import type { Edge } from '@/algorithms/mst'

const props = defineProps<{
  /** Step index in 0..6 corresponding to the 7 stages of thin-tree rounding. */
  step: number
  points: Point[]
  cost: number[][]
  lpArcs: ArcValue[]
  treeEdges: Edge[]
  oriented: OrientedArc[]
  imbalances: VertexImbalance[]
  augmentation: CirculationArc[]
  circuit: number[]
  /** Number of Eulerian circuit edges revealed so far in step 6 (0..circuit.length-1). */
  walkProgress: number
  tourOrder: number[]
}>()

const WIDTH = 520
const HEIGHT = 430
const NODE_RADIUS = 13

const scaled = computed(() => props.points.map(p => ({
  x: 30 + p.x * (WIDTH - 60),
  y: 25 + p.y * (HEIGHT - 50),
})))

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

function directedArc(u: number, v: number): { path: string, mid: { x: number, y: number } } {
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

const backgroundArcs = computed(() => {
  const arcs: { key: string, path: string }[] = []
  for (let u = 0; u < scaled.value.length; u += 1) {
    for (let v = 0; v < scaled.value.length; v += 1) {
      if (u !== v) {
        arcs.push({ key: `${u}-${v}`, path: directedArc(u, v).path })
      }
    }
  }
  return arcs
})

/** Step 1: LP shadow arcs. */
const drawnLpArcs = computed(() => props.lpArcs.map((arc) => {
  const { path, mid } = directedArc(arc.u, arc.v)
  const fractional = isFractional(arc.value)
  const share = Number(arc.value.toFixed(2))
  const c = props.cost[arc.u]![arc.v]!
  return {
    key: `lp-${arc.u}-${arc.v}`,
    path,
    width: 1.2 + 2.2 * arc.value,
    fractional,
    label: { x: mid.x, y: mid.y - 5, text: fractional ? `${share} × ${c}` : `${c}` },
  }
}))

/** Step 2: undirected spanning tree edges. */
const drawnTreeEdges = computed(() => props.treeEdges.map(([u, v]) => {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  return { key: `t-${u}-${v}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}))

/** Steps 3-5: oriented tree arcs. */
const drawnOriented = computed(() => props.oriented.map((arc) => {
  const { path, mid } = directedArc(arc.u, arc.v)
  return {
    key: `o-${arc.u}-${arc.v}`,
    path,
    mid,
    cost: arc.cost,
  }
}))

/** Step 5: GLPK augmentation arcs (terracotta). */
const drawnAugmentation = computed(() => props.augmentation.map((arc) => {
  const { path, mid } = directedArc(arc.u, arc.v)
  const label = arc.multiplicity > 1 ? `${arc.multiplicity}× (${arc.cost})` : `${arc.cost}`
  return {
    key: `aug-${arc.u}-${arc.v}`,
    path,
    mid,
    width: arc.multiplicity > 1 ? 3.2 : 2.2,
    label,
  }
}))

/** Step 6: directed Eulerian circuit legs, split into traversed vs upcoming. */
const circuitLegs = computed(() => {
  const legs: { key: string, path: string, traversed: boolean, current: boolean }[] = []
  for (let i = 0; i < props.circuit.length - 1; i += 1) {
    const u = props.circuit[i]!
    const v = props.circuit[i + 1]!
    legs.push({
      key: `leg-${i}-${u}-${v}`,
      path: directedArc(u, v).path,
      traversed: i < props.walkProgress,
      current: i === props.walkProgress - 1,
    })
  }
  return legs
})

const travellerPos = computed(() => {
  if (props.circuit.length === 0) {
    return null
  }
  const city = props.circuit[Math.min(props.walkProgress, props.circuit.length - 1)]!
  return scaled.value[city] ?? null
})

/** Step 7: shortcut directed tour legs and continuous soft band. */
const tourLegs = computed(() => props.tourOrder.map((u, i, order) => {
  const v = order[(i + 1) % order.length]!
  const { path, mid } = directedArc(u, v)
  return { key: `tour-${u}-${v}`, path, mid, cost: props.cost[u]![v]! }
}))

const tourBandPath = computed(() => {
  if (props.tourOrder.length < 2) {
    return ''
  }
  const first = scaled.value[props.tourOrder[0]!]!
  let path = `M ${first.x} ${first.y}`
  for (let i = 0; i < props.tourOrder.length; i += 1) {
    const u = props.tourOrder[i]!
    const v = props.tourOrder[(i + 1) % props.tourOrder.length]!
    const control = arcControl(u, v)
    const to = scaled.value[v]!
    path += ` Q ${control.x} ${control.y} ${to.x} ${to.y}`
  }
  return path
})

function formatBalance(balance: number): string {
  if (balance > 0) {
    return `+${balance}`
  }
  if (balance < 0) {
    return `${balance}`
  }
  return '0'
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}
</script>

<template>
  <svg
    class="mx-auto mt-2 block w-full max-w-135"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    role="img"
    aria-label="Step-by-step visualisation of thin-tree rounding on the eight-city asymmetric instance."
  >
    <defs>
      <marker
        id="rnd-arrow-dark" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#292b28" />
      </marker>
      <marker
        id="rnd-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#b8512c" />
      </marker>
      <marker
        id="rnd-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="5" markerHeight="5" orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="#b8b7ae" />
      </marker>
    </defs>

    <!-- Faint complete directed backdrop -->
    <g fill="none" stroke="#ecebe3" stroke-width="0.8">
      <path v-for="edge in backgroundArcs" :key="edge.key" :d="edge.path" />
    </g>

    <!-- Step 1: LP shadow -->
    <template v-if="step === 0">
      <g fill="none">
        <path
          v-for="arc in drawnLpArcs"
          :key="arc.key"
          :d="arc.path"
          :stroke="arc.fractional ? '#b8512c' : '#292b28'"
          :stroke-width="arc.width"
          :marker-end="arc.fractional ? 'url(#rnd-arrow-accent)' : 'url(#rnd-arrow-dark)'"
        />
      </g>
      <g font-family="ui-monospace, monospace" font-size="10" text-anchor="middle">
        <text
          v-for="arc in drawnLpArcs"
          :key="`lbl-${arc.key}`"
          :x="arc.label.x"
          :y="arc.label.y"
          :fill="arc.fractional ? '#b8512c' : '#6a6b63'"
          paint-order="stroke"
          stroke="#f7f6f2"
          stroke-width="3"
        >{{ arc.label.text }}</text>
      </g>
    </template>

    <!-- Step 2: Undirected spanning tree over faint LP support -->
    <template v-else-if="step === 1">
      <g fill="none" stroke="#d4d2c7" stroke-width="1.3">
        <path v-for="arc in drawnLpArcs" :key="`bg-${arc.key}`" :d="arc.path" />
      </g>
      <g stroke="#b8512c" stroke-width="2.8" stroke-linecap="round">
        <line
          v-for="edge in drawnTreeEdges"
          :key="edge.key"
          :x1="edge.x1" :y1="edge.y1" :x2="edge.x2" :y2="edge.y2"
        />
      </g>
    </template>

    <!-- Steps 3 & 4: Cheapest oriented tree (+ imbalance badges in step 4) -->
    <template v-else-if="step === 2 || step === 3">
      <g fill="none">
        <path
          v-for="arc in drawnOriented"
          :key="arc.key"
          :d="arc.path"
          stroke="#292b28"
          stroke-width="2.4"
          marker-end="url(#rnd-arrow-dark)"
        />
      </g>
      <g v-if="step === 2" font-family="ui-monospace, monospace" font-size="10" fill="#6a6b63" text-anchor="middle">
        <text
          v-for="arc in drawnOriented"
          :key="`oc-${arc.key}`"
          :x="arc.mid.x"
          :y="arc.mid.y - 5"
          paint-order="stroke"
          stroke="#f7f6f2"
          stroke-width="3"
        >{{ arc.cost }}</text>
      </g>
    </template>

    <!-- Step 5: Oriented tree + GLPK augmentation -->
    <template v-else-if="step === 4">
      <g fill="none">
        <path
          v-for="arc in drawnOriented"
          :key="arc.key"
          :d="arc.path"
          stroke="#292b28"
          stroke-width="2.4"
          marker-end="url(#rnd-arrow-dark)"
        />
        <path
          v-for="arc in drawnAugmentation"
          :key="arc.key"
          :d="arc.path"
          stroke="#b8512c"
          :stroke-width="arc.width"
          stroke-dasharray="6 4"
          marker-end="url(#rnd-arrow-accent)"
        />
      </g>
      <g font-family="ui-monospace, monospace" font-size="10" fill="#b8512c" text-anchor="middle">
        <text
          v-for="arc in drawnAugmentation"
          :key="`al-${arc.key}`"
          :x="arc.mid.x"
          :y="arc.mid.y - 5"
          paint-order="stroke"
          stroke="#f7f6f2"
          stroke-width="3"
        >{{ arc.label }}</text>
      </g>
    </template>

    <!-- Step 6: Animated directed Eulerian circuit -->
    <template v-else-if="step === 5">
      <g fill="none">
        <path
          v-for="leg in circuitLegs"
          :key="leg.key"
          :d="leg.path"
          :stroke="leg.current ? '#b8512c' : leg.traversed ? '#292b28' : '#d2d0c5'"
          :stroke-width="leg.current ? 3.2 : leg.traversed ? 2.2 : 1.5"
          :marker-end="leg.current ? 'url(#rnd-arrow-accent)' : leg.traversed ? 'url(#rnd-arrow-dark)' : 'url(#rnd-arrow-muted)'"
        />
      </g>
      <circle
        v-if="travellerPos"
        :cx="travellerPos.x"
        :cy="travellerPos.y"
        :r="NODE_RADIUS + 6"
        fill="none"
        stroke="#b8512c"
        stroke-width="2.2"
      />
    </template>

    <!-- Step 7: Shortcut ATSP tour -->
    <template v-else>
      <g fill="none" stroke="#d5d3c8" stroke-width="1.3">
        <path v-for="leg in circuitLegs" :key="`ul-${leg.key}`" :d="leg.path" />
      </g>
      <path
        v-if="tourBandPath"
        :d="tourBandPath"
        fill="none"
        stroke="#b8512c"
        stroke-opacity="0.16"
        stroke-width="11"
        stroke-linejoin="round"
      />
      <g fill="none">
        <path
          v-for="leg in tourLegs"
          :key="leg.key"
          :d="leg.path"
          stroke="#b8512c"
          stroke-width="2.4"
          marker-end="url(#rnd-arrow-accent)"
        />
      </g>
      <g font-family="ui-monospace, monospace" font-size="10" fill="#b8512c" text-anchor="middle">
        <text
          v-for="leg in tourLegs"
          :key="`tl-${leg.key}`"
          :x="leg.mid.x"
          :y="leg.mid.y - 5"
          paint-order="stroke"
          stroke="#f7f6f2"
          stroke-width="3"
        >{{ leg.cost }}</text>
      </g>
    </template>

    <!-- Cities -->
    <g>
      <g v-for="(p, i) in scaled" :key="i">
        <circle
          :cx="p.x"
          :cy="p.y"
          :r="NODE_RADIUS"
          :fill="step === 3 && imbalances[i]?.balance !== 0 ? '#fdf3ee' : '#f7f6f2'"
          :stroke="step === 3 && imbalances[i]?.balance !== 0 ? '#b8512c' : '#292b28'"
          stroke-width="1.5"
        />
        <text
          :x="p.x"
          :y="p.y + 4"
          text-anchor="middle"
          font-size="12"
          font-weight="600"
          fill="#292b28"
        >{{ cityLabel(i) }}</text>
        <!-- Step 4: degree imbalance badge -->
        <g v-if="step === 3 && imbalances[i]" :transform="`translate(${p.x + 15} ${p.y - 14})`">
          <rect
            x="-12" y="-9" width="24" height="16" rx="8"
            :fill="imbalances[i]!.balance === 0 ? '#eeece5' : '#b8512c'"
          />
          <text
            x="0" y="2.5"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="10"
            font-weight="600"
            :fill="imbalances[i]!.balance === 0 ? '#6a6b63' : '#ffffff'"
          >{{ formatBalance(imbalances[i]!.balance) }}</text>
        </g>
      </g>
    </g>
  </svg>
</template>

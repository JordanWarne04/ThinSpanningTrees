<script setup lang="ts">
import { RotateCcw, Zap } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { Point } from '@/algorithms/instance'
import { effectiveResistances, electricalFlow } from '@/algorithms/resistance'
import type { WeightedEdge } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { RESISTANCE_PRESETS } from './presetGraphs'

const props = defineProps<{
  presetId: string
  points: Point[]
  edges: WeightedEdge[]
  selectedEdgeIndex: number
}>()

const emit = defineEmits<{
  'select-preset': [id: string]
  'select-edge': [index: number]
  'update-weight': [index: number, weight: number]
  'reset-weights': []
}>()

const WIDTH = 520
const HEIGHT = 370
const NODE_RADIUS = 13

type ViewMode = 'probabilities' | 'current'
const mode = ref<ViewMode>('probabilities')

const scaled = computed(() => props.points.map(p => ({
  x: 34 + p.x * (WIDTH - 68),
  y: 28 + p.y * (HEIGHT - 56),
})))

const resistances = computed(() => effectiveResistances(props.points.length, props.edges))

const selected = computed(() =>
  resistances.value[props.selectedEdgeIndex] ?? resistances.value[0]!)

const flow = computed(() =>
  electricalFlow(props.points.length, props.edges, selected.value.u, selected.value.v))

const probabilitySum = computed(() =>
  resistances.value.reduce((sum, e) => sum + e.probability, 0))

const fosterResidual = computed(() =>
  Math.abs(probabilitySum.value - (props.points.length - 1)))

const sliderValue = computed({
  get: () => [Number(selected.value.weight.toFixed(1))],
  set: (val: number[]) => {
    const next = val[0]
    if (next !== undefined) {
      emit('update-weight', props.selectedEdgeIndex, next)
    }
  },
})

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

/** Blend from muted warm grey (#bdbbb1) at t = 0 to terracotta (#b8512c) at t = 1. */
function accentScale(t: number): string {
  const clamped = Math.min(1, Math.max(0, t))
  const r = Math.round(189 + (184 - 189) * clamped)
  const g = Math.round(187 + (81 - 187) * clamped)
  const b = Math.round(177 + (44 - 177) * clamped)
  return `rgb(${r}, ${g}, ${b})`
}

/** Light cream to soft terracotta tint for vertex potentials in current mode. */
function potentialFill(vertex: number): string {
  if (mode.value !== 'current') {
    return '#f7f6f2'
  }
  const maxP = flow.value.effectiveResistance
  const t = maxP > 1e-9 ? flow.value.potentials[vertex]! / maxP : 0
  const r = Math.round(247 + (235 - 247) * t)
  const g = Math.round(246 + (196 - 246) * t)
  const b = Math.round(242 + (179 - 242) * t)
  return `rgb(${r}, ${g}, ${b})`
}

function edgeMidpoint(u: number, v: number): { x: number, y: number } {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** Trim a directed segment clear of the node circles for current arrows. */
function trimmedSegment(from: number, to: number) {
  const a = scaled.value[from]!
  const b = scaled.value[to]!
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  if (len < 1e-6) {
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  }
  return {
    x1: a.x + (dx / len) * (NODE_RADIUS + 2),
    y1: a.y + (dy / len) * (NODE_RADIUS + 2),
    x2: b.x - (dx / len) * (NODE_RADIUS + 6),
    y2: b.y - (dy / len) * (NODE_RADIUS + 6),
  }
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive effective resistance explorer">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 17</span>
      <span>WHAT ELECTRICITY SEES</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Graph preset">
      <Button
        v-for="preset in RESISTANCE_PRESETS"
        :key="preset.id"
        variant="outline"
        size="sm"
        :aria-pressed="presetId === preset.id"
        :class="presetId === preset.id ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="emit('select-preset', preset.id)"
      >
        {{ preset.name }}
      </Button>
      <Button variant="outline" size="sm" @click="emit('reset-weights')">
        <RotateCcw class="size-3.5" aria-hidden="true" />
        Reset weights
      </Button>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Display mode">
      <span class="text-xs text-muted-foreground">View:</span>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'probabilities'"
        :class="mode === 'probabilities' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="mode = 'probabilities'"
      >
        Tree probabilities
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'current'"
        :class="mode === 'current' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="mode = 'current'"
      >
        <Zap class="size-3.5" aria-hidden="true" />
        Current flow
      </Button>
      <span class="text-xs text-muted-foreground">
        {{ mode === 'current'
          ? `1 unit of current injected at ${cityLabel(selected.u)} (+1) and extracted at ${cityLabel(selected.v)} (-1).`
          : 'Click any edge to tune its conductance.' }}
      </span>
    </div>

    <svg
      class="mx-auto mt-2 block w-full max-w-135"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-label="mode === 'current'
        ? `Electrical current flow from ${cityLabel(selected.u)} to ${cityLabel(selected.v)}. Vertices are shaded by potential and edges show current direction and magnitude.`
        : 'Electrical network graph. Each edge is coloured and thickened by its Kirchhoff spanning-tree inclusion probability and labelled with that probability. Click any edge to adjust its conductance.'"
    >
      <defs>
        <marker
          id="elec-arrow-accent" viewBox="0 0 10 10" refX="7" refY="5"
          markerWidth="5" markerHeight="5" orient="auto"
        >
          <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
        </marker>
        <marker
          id="elec-arrow-muted" viewBox="0 0 10 10" refX="7" refY="5"
          markerWidth="5" markerHeight="5" orient="auto"
        >
          <path d="M0 1 L9 5 L0 9 z" fill="#8b8a80" />
        </marker>
      </defs>

      <!-- Edges -->
      <g>
        <g
          v-for="(edge, index) in resistances"
          :key="`${edge.u}-${edge.v}`"
          class="cursor-pointer"
          role="button"
          tabindex="0"
          :aria-pressed="selectedEdgeIndex === index"
          :aria-label="`Select edge ${cityLabel(edge.u)}-${cityLabel(edge.v)}, probability ${edge.probability.toFixed(2)}`"
          @click="emit('select-edge', index)"
          @keydown.enter.prevent="emit('select-edge', index)"
          @keydown.space.prevent="emit('select-edge', index)"
        >
          <!-- Wide invisible hit target -->
          <line
            :x1="scaled[edge.u]!.x"
            :y1="scaled[edge.u]!.y"
            :x2="scaled[edge.v]!.x"
            :y2="scaled[edge.v]!.y"
            stroke="transparent"
            stroke-width="16"
          />
          <!-- Selection halo -->
          <line
            v-if="selectedEdgeIndex === index"
            :x1="scaled[edge.u]!.x"
            :y1="scaled[edge.u]!.y"
            :x2="scaled[edge.v]!.x"
            :y2="scaled[edge.v]!.y"
            stroke="#292b28"
            stroke-opacity="0.16"
            stroke-width="10"
            stroke-linecap="round"
          />

          <template v-if="mode === 'probabilities'">
            <line
              :x1="scaled[edge.u]!.x"
              :y1="scaled[edge.u]!.y"
              :x2="scaled[edge.v]!.x"
              :y2="scaled[edge.v]!.y"
              :stroke="accentScale(edge.probability)"
              :stroke-width="1.4 + 3.0 * edge.probability"
              stroke-linecap="round"
            />
          </template>

          <template v-else>
            <line
              v-if="flow.edgeCurrents[index]!.current < 1e-3"
              :x1="scaled[edge.u]!.x"
              :y1="scaled[edge.u]!.y"
              :x2="scaled[edge.v]!.x"
              :y2="scaled[edge.v]!.y"
              stroke="#e5e4dc"
              stroke-width="1.1"
            />
            <line
              v-else
              v-bind="trimmedSegment(flow.edgeCurrents[index]!.from, flow.edgeCurrents[index]!.to)"
              :stroke="index === selectedEdgeIndex ? '#b8512c' : accentScale(flow.edgeCurrents[index]!.current)"
              :stroke-width="1.3 + 3.1 * flow.edgeCurrents[index]!.current"
              stroke-linecap="round"
              :marker-end="index === selectedEdgeIndex || flow.edgeCurrents[index]!.current > 0.35 ? 'url(#elec-arrow-accent)' : 'url(#elec-arrow-muted)'"
            />
          </template>
        </g>
      </g>

      <!-- Edge labels -->
      <g font-family="ui-monospace, monospace" font-size="10" text-anchor="middle" style="pointer-events: none">
        <template v-if="mode === 'probabilities'">
          <text
            v-for="(edge, index) in resistances"
            :key="`lbl-${edge.u}-${edge.v}`"
            :x="edgeMidpoint(edge.u, edge.v).x"
            :y="edgeMidpoint(edge.u, edge.v).y - 5"
            :fill="selectedEdgeIndex === index ? '#292b28' : edge.probability > 0.75 ? '#b8512c' : '#6a6b63'"
            :font-weight="selectedEdgeIndex === index ? '700' : '400'"
            paint-order="stroke"
            stroke="#f7f6f2"
            stroke-width="3"
          >{{ edge.probability.toFixed(2) }}</text>
        </template>
        <template v-else>
          <text
            v-for="(cur, index) in flow.edgeCurrents"
            v-show="cur.current >= 0.005"
            :key="`clbl-${cur.from}-${cur.to}`"
            :x="edgeMidpoint(cur.from, cur.to).x"
            :y="edgeMidpoint(cur.from, cur.to).y - 5"
            :fill="index === selectedEdgeIndex ? '#b8512c' : '#6a6b63'"
            :font-weight="index === selectedEdgeIndex ? '700' : '400'"
            paint-order="stroke"
            stroke="#f7f6f2"
            stroke-width="3"
          >{{ cur.current.toFixed(2) }}</text>
        </template>
      </g>

      <!-- Vertices -->
      <g>
        <g v-for="(p, i) in scaled" :key="i">
          <circle
            :cx="p.x"
            :cy="p.y"
            :r="NODE_RADIUS"
            :fill="potentialFill(i)"
            :stroke="mode === 'current' && (i === selected.u || i === selected.v) ? '#b8512c' : '#292b28'"
            :stroke-width="mode === 'current' && (i === selected.u || i === selected.v) ? 2.2 : 1.5"
          />
          <text
            :x="p.x"
            :y="p.y + 4"
            text-anchor="middle"
            font-size="12"
            font-weight="600"
            fill="#292b28"
          >{{ cityLabel(i) }}</text>

          <!-- Potential label and source/sink badge in current flow mode -->
          <text
            v-if="mode === 'current'"
            :x="p.x"
            :y="p.y + NODE_RADIUS + 12"
            text-anchor="middle"
            font-family="ui-monospace, monospace"
            font-size="9.5"
            :fill="i === selected.u ? '#b8512c' : '#6a6b63'"
            paint-order="stroke"
            stroke="#f7f6f2"
            stroke-width="3"
          >{{ flow.potentials[i]!.toFixed(2) }}</text>
          <text
            v-if="mode === 'current' && (i === selected.u || i === selected.v)"
            :x="p.x + 15"
            :y="p.y - 11"
            font-family="ui-monospace, monospace"
            font-size="10"
            font-weight="700"
            :fill="i === selected.u ? '#b8512c' : '#292b28'"
          >{{ i === selected.u ? '+1' : '-1' }}</text>
        </g>
      </g>
    </svg>

    <div class="mt-3 rounded-md border bg-secondary/40 px-4 py-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span class="text-foreground">
          Conductance of edge
          <strong class="font-mono text-primary">
            {{ cityLabel(selected.u) }}-{{ cityLabel(selected.v) }}
          </strong>
        </span>
        <span class="font-mono text-muted-foreground">
          λ = {{ selected.weight.toFixed(1) }} (resistance {{ (1 / selected.weight).toFixed(2) }})
        </span>
      </div>
      <Slider
        v-model="sliderValue"
        class="mt-3 mb-1"
        :min="0.1"
        :max="8"
        :step="0.1"
        aria-label="Selected edge conductance"
      />
    </div>

    <dl class="stat-grid mt-5 sm:grid-cols-4">
      <div>
        <dt class="stat-label">SELECTED EDGE</dt>
        <dd class="stat-value">
          {{ cityLabel(selected.u) }}-{{ cityLabel(selected.v) }}
        </dd>
      </div>
      <div>
        <dt class="stat-label">EFFECTIVE RESISTANCE</dt>
        <dd class="stat-value">{{ selected.resistance.toFixed(3) }}</dd>
      </div>
      <div>
        <dt class="stat-label">
          <template v-if="mode === 'current'">DIRECT CURRENT <MathExpression expr="I_e" /></template>
          <template v-else>PROBABILITY <MathExpression expr="\lambda R_{\mathrm{eff}}" /></template>
        </dt>
        <dd class="stat-value text-primary">{{ selected.probability.toFixed(3) }}</dd>
      </div>
      <div>
        <dt class="stat-label">FOSTER SUM (<MathExpression :expr="`n - 1 = ${points.length - 1}`" />)</dt>
        <dd class="stat-value">
          {{ probabilitySum.toFixed(2) }}
          <span class="block font-mono text-[10px] font-normal text-muted-foreground">
            residual {{ fosterResidual.toExponential(1) }}
          </span>
        </dd>
      </div>
    </dl>

    <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
      In <strong>Current flow</strong> mode, vertex potentials (shown beneath each node, shifted so
      {{ cityLabel(selected.v) }} sits at 0.00) and edge currents are computed numerically from the
      Laplacian pseudoinverse (max KCL residual {{ flow.maxKclResidual.toExponential(1) }}). Notice
      that the direct current through the selected edge,
      <MathExpression :expr="`\\lambda_{${cityLabel(selected.u)}${cityLabel(selected.v)}} R_{\\mathrm{eff}}`" />,
      is numerically identical to its Kirchhoff spanning-tree probability.
    </p>
  </div>
</template>

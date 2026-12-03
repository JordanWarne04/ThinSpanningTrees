<script setup lang="ts">
import { Dices, Footprints, Pause, Play, RefreshCw, RotateCcw, StepForward } from '@lucide/vue'
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Point } from '@/algorithms/instance'
import type { Edge } from '@/algorithms/mst'
import { mulberry32 } from '@/algorithms/random'
import {
  convergenceCurve,
  empiricalEdgeFrequencies,
  wilsonSample,
  wilsonTrace,
} from '@/algorithms/resistance'
import type { WeightedEdge } from '@/algorithms/thinness'
import { Button } from '@/components/ui/button'
import ConvergenceChart from './ConvergenceChart.vue'
import WilsonScatterChart, { type ScatterEdgePoint } from './WilsonScatterChart.vue'

const props = defineProps<{
  points: Point[]
  edges: WeightedEdge[]
}>()

const WIDTH = 380
const HEIGHT = 270
const NODE_RADIUS = 11
const SAMPLE_SIZES = [100, 500, 2000] as const
const CONVERGENCE_CHECKPOINTS = [25, 50, 100, 250, 500, 1000, 2000]

type DemoMode = 'walk' | 'batch'

const mode = ref<DemoMode>('walk')
const seed = ref(17)
const sampleSize = ref<number>(500)
const singleSeed = ref(101)
const drawnTree = ref<Edge[]>([])
const reducedMotion = usePreferredReducedMotion()

const scaled = computed(() => props.points.map(p => ({
  x: 26 + p.x * (WIDTH - 52),
  y: 24 + p.y * (HEIGHT - 48),
})))

/* Step-by-step Wilson walk trace */
const trace = computed(() =>
  wilsonTrace(props.points.length, props.edges, mulberry32(seed.value), 0))
const frameIndex = ref(0)
const playing = ref(false)

const currentFrame = computed(() =>
  trace.value.frames[Math.min(frameIndex.value, trace.value.frames.length - 1)]!)

const { pause, resume } = useIntervalFn(
  () => {
    if (frameIndex.value >= trace.value.frames.length - 1) {
      pause()
      playing.value = false
      return
    }
    frameIndex.value += 1
  },
  550,
  { immediate: false },
)

function restartWalk(): void {
  pause()
  playing.value = false
  frameIndex.value = 0
}

function stepForward(): void {
  pause()
  playing.value = false
  if (frameIndex.value < trace.value.frames.length - 1) {
    frameIndex.value += 1
  }
}

function togglePlay(): void {
  if (playing.value) {
    pause()
    playing.value = false
    return
  }
  if (frameIndex.value >= trace.value.frames.length - 1) {
    frameIndex.value = 0
  }
  if (reducedMotion.value === 'reduce') {
    frameIndex.value = trace.value.frames.length - 1
    return
  }
  playing.value = true
  resume()
}

watch(() => [props.points, props.edges, seed.value], () => {
  restartWalk()
}, { deep: true })

watch(mode, (next) => {
  if (next !== 'walk') {
    pause()
    playing.value = false
  }
})

/* Batch sampling and 1/sqrt(N) convergence */
const experiment = computed(() =>
  empiricalEdgeFrequencies(props.points.length, props.edges, sampleSize.value, seed.value))

const curve = computed(() =>
  convergenceCurve(props.points.length, props.edges, CONVERGENCE_CHECKPOINTS, seed.value))

watch(() => [props.points, props.edges, sampleSize.value, seed.value], () => {
  drawnTree.value = experiment.value.lastTree
}, { immediate: true, deep: true })

function drawOneTree(): void {
  singleSeed.value += 1
  drawnTree.value = wilsonSample(props.points.length, props.edges, mulberry32(singleSeed.value))
}

function nextSeed(): void {
  seed.value += 1
}

function prevSeed(): void {
  if (seed.value > 1) {
    seed.value -= 1
  }
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

const scatterPoints = computed<ScatterEdgePoint[]>(() =>
  experiment.value.edges.map(edge => ({
    label: `${cityLabel(edge.u)}-${cityLabel(edge.v)}`,
    predicted: edge.probability,
    empirical: edge.empirical,
    count: edge.count,
  })))

const meanError = computed(() => {
  const list = experiment.value.edges
  if (list.length === 0) {
    return 0
  }
  return list.reduce((sum, e) => sum + Math.abs(e.empirical - e.probability), 0) / list.length
})

const rmse = computed(() => {
  const list = experiment.value.edges
  if (list.length === 0) {
    return 0
  }
  const sq = list.reduce((sum, e) => sum + (e.empirical - e.probability) ** 2, 0)
  return Math.sqrt(sq / list.length)
})

const fosterNumericSum = computed(() =>
  experiment.value.edges.reduce((sum, e) => sum + e.probability, 0))

function edgeSetKeys(list: Edge[]): Set<string> {
  return new Set(list.map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`)))
}

const batchTreeKeys = computed(() => edgeSetKeys(drawnTree.value))
const walkTreeKeys = computed(() => edgeSetKeys(currentFrame.value.treeEdges))

function pathSegments(vertices: number[]): { key: string, x1: number, y1: number, x2: number, y2: number }[] {
  const segs: { key: string, x1: number, y1: number, x2: number, y2: number }[] = []
  for (let i = 0; i < vertices.length - 1; i += 1) {
    const a = scaled.value[vertices[i]!]!
    const b = scaled.value[vertices[i + 1]!]!
    segs.push({ key: `${i}-${vertices[i]}-${vertices[i + 1]}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y })
  }
  return segs
}

const walkTrailSegments = computed(() => pathSegments(currentFrame.value.walkPath))
const erasedLoopSegments = computed(() => pathSegments(currentFrame.value.erasedLoop))

function isEdgeIn(keys: Set<string>, u: number, v: number): boolean {
  return keys.has(u < v ? `${u}-${v}` : `${v}-${u}`)
}

onBeforeUnmount(pause)
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Wilson sampling versus Kirchhoff prediction">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 18</span>
      <span>WILSON SAMPLING AND CONVERGENCE</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'walk'"
        :class="mode === 'walk' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="mode = 'walk'"
      >
        <Footprints class="size-3.5" aria-hidden="true" />
        Step-by-step walk
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="mode === 'batch'"
        :class="mode === 'batch' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="mode = 'batch'"
      >
        <Dices class="size-3.5" aria-hidden="true" />
        Batch convergence
      </Button>

      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

      <span class="text-xs text-muted-foreground">Seed:</span>
      <Button variant="outline" size="sm" :disabled="seed <= 1" aria-label="Previous seed" @click="prevSeed">
        -
      </Button>
      <span class="min-w-7 text-center font-mono text-xs text-foreground">{{ seed }}</span>
      <Button variant="outline" size="sm" aria-label="Next seed" @click="nextSeed">
        +
      </Button>
    </div>

    <!-- Mode A: Animated step-by-step Wilson random walk with loop erasure -->
    <template v-if="mode === 'walk'">
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" @click="togglePlay">
          <Pause v-if="playing" class="size-3.5" aria-hidden="true" />
          <Play v-else class="size-3.5" aria-hidden="true" />
          {{ playing ? 'Pause' : 'Play walk' }}
        </Button>
        <Button
          variant="outline"
          size="sm"
          :disabled="frameIndex >= trace.frames.length - 1"
          @click="stepForward"
        >
          <StepForward class="size-3.5" aria-hidden="true" />
          Step
        </Button>
        <Button variant="outline" size="sm" @click="restartWalk">
          <RotateCcw class="size-3.5" aria-hidden="true" />
          Restart
        </Button>
        <span class="font-mono text-xs text-muted-foreground">
          Step {{ frameIndex }} / {{ trace.frames.length - 1 }}
        </span>
      </div>

      <p class="mt-3 text-xs leading-relaxed text-foreground" role="status">
        {{ currentFrame.message }}
      </p>

      <div class="mt-2 flex flex-wrap items-center gap-5 text-[11px] text-muted-foreground" aria-hidden="true">
        <span class="inline-flex items-center gap-2">
          <span class="inline-block h-0.5 w-5 bg-foreground" />
          Growing tree
        </span>
        <span class="inline-flex items-center gap-2">
          <span class="inline-block h-0.5 w-5 border-t-2 border-dashed border-primary" />
          Active walk
        </span>
        <span class="inline-flex items-center gap-2">
          <span class="inline-block h-1.5 w-5 rounded-full bg-primary/30" />
          Erased loop
        </span>
      </div>

      <svg
        class="mx-auto mt-3 block w-full max-w-115"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="Animated step-by-step trace of Wilson's algorithm showing the growing
          spanning tree, the active weighted random walk, and loop erasures."
      >
        <!-- Backdrop edges -->
        <g stroke="#e5e4dc" stroke-width="1.1">
          <line
            v-for="edge in edges"
            :key="`bg-${edge.u}-${edge.v}`"
            :x1="scaled[edge.u]!.x"
            :y1="scaled[edge.u]!.y"
            :x2="scaled[edge.v]!.x"
            :y2="scaled[edge.v]!.y"
          />
        </g>

        <!-- Erased loop highlight -->
        <g stroke="#b8512c" stroke-opacity="0.32" stroke-width="7" stroke-linecap="round">
          <line
            v-for="seg in erasedLoopSegments"
            :key="`er-${seg.key}`"
            :x1="seg.x1" :y1="seg.y1" :x2="seg.x2" :y2="seg.y2"
          />
        </g>

        <!-- Committed tree edges -->
        <g stroke="#292b28" stroke-width="2.6" stroke-linecap="round">
          <line
            v-for="edge in edges.filter(e => isEdgeIn(walkTreeKeys, e.u, e.v))"
            :key="`tr-${edge.u}-${edge.v}`"
            :x1="scaled[edge.u]!.x"
            :y1="scaled[edge.u]!.y"
            :x2="scaled[edge.v]!.x"
            :y2="scaled[edge.v]!.y"
          />
        </g>

        <!-- Active random walk trail -->
        <g stroke="#b8512c" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round">
          <line
            v-for="seg in walkTrailSegments"
            :key="`wk-${seg.key}`"
            :x1="seg.x1" :y1="seg.y1" :x2="seg.x2" :y2="seg.y2"
          />
        </g>

        <!-- Active walker ring -->
        <circle
          :cx="scaled[currentFrame.activeVertex]!.x"
          :cy="scaled[currentFrame.activeVertex]!.y"
          :r="NODE_RADIUS + 5"
          fill="none"
          stroke="#b8512c"
          stroke-width="2"
        />

        <!-- Vertices -->
        <g>
          <g v-for="(p, i) in scaled" :key="i">
            <circle
              :cx="p.x"
              :cy="p.y"
              :r="NODE_RADIUS"
              :fill="i === 0 ? '#292b28' : '#f7f6f2'"
              stroke="#292b28"
              stroke-width="1.4"
            />
            <text
              :x="p.x"
              :y="p.y + 3.5"
              text-anchor="middle"
              font-size="10.5"
              font-weight="600"
              :fill="i === 0 ? '#f7f6f2' : '#292b28'"
            >{{ cityLabel(i) }}</text>
          </g>
        </g>
      </svg>

      <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
        City A (filled) is the root. Each unvisited city launches a weighted random walk
        using the conductances from FIG. 17; any cycle is erased the moment it closes, and
        the remaining simple path joins the tree. Change the seed to replay a different walk.
      </p>
    </template>

    <!-- Mode B: Fast batch sampling, Kirchhoff scatter, and 1/sqrt(N) convergence -->
    <template v-else>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" @click="drawOneTree">
          <Dices class="size-3.5" aria-hidden="true" />
          Draw 1 tree
        </Button>
        <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
        <span class="text-xs text-muted-foreground">Samples N:</span>
        <Button
          v-for="count in SAMPLE_SIZES"
          :key="count"
          variant="outline"
          size="sm"
          :aria-pressed="sampleSize === count"
          :class="sampleSize === count ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
          @click="sampleSize = count"
        >
          {{ count }}
        </Button>
        <Button variant="outline" size="sm" @click="nextSeed">
          <RefreshCw class="size-3.5" aria-hidden="true" />
          New seed
        </Button>
      </div>

      <div class="mt-5 grid items-center gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div class="flex flex-col gap-2">
          <svg
            class="mx-auto block w-full max-w-95"
            :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
            role="img"
            aria-label="One spanning tree sampled by Wilson's algorithm on the current graph,
              highlighted in terracotta over the remaining edges."
          >
            <g stroke-linecap="round">
              <line
                v-for="edge in edges"
                :key="`w-${edge.u}-${edge.v}`"
                :x1="scaled[edge.u]!.x"
                :y1="scaled[edge.u]!.y"
                :x2="scaled[edge.v]!.x"
                :y2="scaled[edge.v]!.y"
                :stroke="isEdgeIn(batchTreeKeys, edge.u, edge.v) ? '#b8512c' : '#e5e4dc'"
                :stroke-width="isEdgeIn(batchTreeKeys, edge.u, edge.v) ? 2.8 : 1.2"
              />
            </g>
            <g>
              <g v-for="(p, i) in scaled" :key="i">
                <circle :cx="p.x" :cy="p.y" :r="NODE_RADIUS" fill="#f7f6f2" stroke="#292b28" stroke-width="1.4" />
                <text
                  :x="p.x"
                  :y="p.y + 3.5"
                  text-anchor="middle"
                  font-size="10.5"
                  font-weight="600"
                  fill="#292b28"
                >{{ cityLabel(i) }}</text>
              </g>
            </g>
          </svg>
          <p class="text-center text-[11px] text-muted-foreground">
            One sampled spanning tree (all {{ drawnTree.length }} = n - 1 edges).
          </p>
        </div>

        <WilsonScatterChart :points="scatterPoints" :samples="sampleSize" />
      </div>

      <div class="mt-6 border-t pt-5">
        <p class="mb-2 text-[10px] font-medium tracking-[0.18em] text-muted-foreground">
          SAMPLING ERROR VERSUS 1 / SQRT(N) (SEED {{ seed }})
        </p>
        <ConvergenceChart :points="curve" />
      </div>

      <dl class="stat-grid mt-5 sm:grid-cols-4">
        <div>
          <dt class="stat-label">TREES SAMPLED</dt>
          <dd class="stat-value">{{ sampleSize }}</dd>
        </div>
        <div>
          <dt class="stat-label">MEAN / RMSE ERROR</dt>
          <dd class="stat-value">{{ meanError.toFixed(3) }} / {{ rmse.toFixed(3) }}</dd>
        </div>
        <div>
          <dt class="stat-label">MAX EDGE ERROR</dt>
          <dd class="stat-value text-primary">{{ experiment.maxError.toFixed(3) }}</dd>
        </div>
        <div>
          <dt class="stat-label">FOSTER CHECK</dt>
          <dd class="stat-value">
            {{ fosterNumericSum.toFixed(2) }}
            <span class="block font-mono text-[10px] font-normal text-muted-foreground">
              exact n - 1 = {{ points.length - 1 }}
            </span>
          </dd>
        </div>
      </dl>

      <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
        Kirchhoff's formula and Foster's sum are exact mathematical identities. Here, the
        predicted coordinates come from floating-point Laplacian pseudoinversion and the
        vertical coordinates are Monte Carlo estimates over {{ sampleSize }} independent
        Wilson draws (seed {{ seed }}), whose error shrinks at the expected 1 / sqrt(N) rate.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  allCutRatios,
  bfsSpanningTree,
  sampleRandomMstDistribution,
  sampleThinnessDistribution,
  type CutScatterPoint,
  type ThinnessSampleStats,
} from '@/algorithms/concentration'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure, type Point } from '@/algorithms/instance'
import { fitMaxEntropyMarginals, scaleShadowToTreePolytope, type TargetEdge } from '@/algorithms/maxEntropy'
import { mulberry32 } from '@/algorithms/random'
import { wilsonSample } from '@/algorithms/resistance'
import { spanningTreeByWeight, symmetrizedShadow, thinness, type WeightedEdge } from '@/algorithms/thinness'
import { RING_EDGES, RING_POINTS } from '@/chapters/thinness/ringGraph'
import { Button } from '@/components/ui/button'
import { createSolver } from '@/lib/solver'
import CutOverloadScatterChart from './CutOverloadScatterChart.vue'
import ThinnessHistogramChart, { type ThinnessBin } from './ThinnessHistogramChart.vue'

const SEED = 37
const CITY_COUNT = 8
const SAMPLE_SIZES = [100, 300, 1000] as const
const WIDTH = 360
const HEIGHT = 260
const NODE_RADIUS = 11

const raw = generateInstance(CITY_COUNT, SEED)
const cost = metricClosure(raw.cost)

const GRID_POINTS: Point[] = [
  { x: 0.14, y: 0.28 },
  { x: 0.38, y: 0.28 },
  { x: 0.62, y: 0.28 },
  { x: 0.86, y: 0.28 },
  { x: 0.14, y: 0.72 },
  { x: 0.38, y: 0.72 },
  { x: 0.62, y: 0.72 },
  { x: 0.86, y: 0.72 },
]

const GRID_TARGETS: TargetEdge[] = [
  { u: 0, v: 1, target: 0.85 },
  { u: 1, v: 2, target: 0.80 },
  { u: 2, v: 3, target: 0.85 },
  { u: 4, v: 5, target: 0.60 },
  { u: 5, v: 6, target: 0.55 },
  { u: 6, v: 7, target: 0.60 },
  { u: 0, v: 4, target: 0.75 },
  { u: 1, v: 5, target: 0.60 },
  { u: 2, v: 6, target: 0.65 },
  { u: 3, v: 7, target: 0.75 },
]

const GRID_REF: WeightedEdge[] = GRID_TARGETS.map(e => ({
  u: e.u,
  v: e.v,
  weight: e.target / (1 - 1 / CITY_COUNT),
}))

// Ring with chords (8-city 4-regular): outer ring edges get 0.60, chords get 0.275 (sum = 7.00).
const RING_TARGETS: TargetEdge[] = RING_EDGES.map((e, idx) => ({
  u: e.u,
  v: e.v,
  target: idx % 2 === 0 ? 0.60 : 0.275,
}))
const RING_REF: WeightedEdge[] = RING_TARGETS.map(e => ({
  u: e.u,
  v: e.v,
  weight: e.target / (1 - 1 / CITY_COUNT),
}))

let cachedGridFitted: WeightedEdge[] | null = null
let cachedRingFitted: WeightedEdge[] | null = null

function getGridFitted(): WeightedEdge[] {
  if (!cachedGridFitted) {
    const fit = fitMaxEntropyMarginals(CITY_COUNT, GRID_TARGETS, {
      method: 'multiplicative',
      stepSize: 0.6,
    })
    cachedGridFitted = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
  }
  return cachedGridFitted
}

function getRingFitted(): WeightedEdge[] {
  if (!cachedRingFitted) {
    const fit = fitMaxEntropyMarginals(CITY_COUNT, RING_TARGETS, {
      method: 'multiplicative',
      stepSize: 0.6,
    })
    cachedRingFitted = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
  }
  return cachedRingFitted
}

type SourceId = 'atsp-shadow' | 'skewed-grid' | 'ring-chords'
type SolverState = 'solving' | 'done' | 'unsupported' | 'error'

const sourceId = ref<SourceId>('atsp-shadow')
const sampleSize = ref<number>(100)
const seed = ref(42)
const scatterTreeMode = ref<'single' | 'best'>('single')
const solverState = ref<SolverState>('solving')
const errorMessage = ref('')

const atspShadow = ref<WeightedEdge[] | null>(null)
const atspFitted = ref<WeightedEdge[] | null>(null)

const activeData = computed(() => {
  if (sourceId.value === 'atsp-shadow') {
    if (!atspShadow.value || !atspFitted.value) {
      return null
    }
    return {
      points: raw.points,
      reference: atspShadow.value,
      fitted: atspFitted.value,
      uniform: atspShadow.value.map(e => ({ u: e.u, v: e.v, weight: 1 })),
    }
  }
  if (sourceId.value === 'ring-chords') {
    return {
      points: RING_POINTS,
      reference: RING_REF,
      fitted: getRingFitted(),
      uniform: RING_REF.map(e => ({ u: e.u, v: e.v, weight: 1 })),
    }
  }
  return {
    points: GRID_POINTS,
    reference: GRID_REF,
    fitted: getGridFitted(),
    uniform: GRID_REF.map(e => ({ u: e.u, v: e.v, weight: 1 })),
  }
})

const experiment = computed<{
  maxEntropy: ThinnessSampleStats
  uniform: ThinnessSampleStats
  randomMst: ThinnessSampleStats
  greedyThinness: number
  bfsThinness: number
  bins: ThinnessBin[]
  singleDrawThinness: number
  singleCutPoints: CutScatterPoint[]
  bestCutPoints: CutScatterPoint[]
} | null>(() => {
  const data = activeData.value
  if (!data) {
    return null
  }
  const maxEntropy = sampleThinnessDistribution(
    CITY_COUNT,
    data.fitted,
    data.reference,
    sampleSize.value,
    seed.value,
  )
  const uniform = sampleThinnessDistribution(
    CITY_COUNT,
    data.uniform,
    data.reference,
    sampleSize.value,
    seed.value,
  )
  const randomMst = sampleRandomMstDistribution(
    CITY_COUNT,
    data.reference,
    data.reference,
    sampleSize.value,
    seed.value,
  )
  const greedyTree = spanningTreeByWeight(CITY_COUNT, data.reference, 'max')
  const greedyThinness = thinness(greedyTree, data.reference, CITY_COUNT)
  const bfsTree = bfsSpanningTree(CITY_COUNT, data.reference, 0)
  const bfsThinness = thinness(bfsTree, data.reference, CITY_COUNT)

  const allLevels = new Set<string>()
  for (const v of maxEntropy.values) allLevels.add(v.toFixed(2))
  for (const v of uniform.values) allLevels.add(v.toFixed(2))
  for (const v of randomMst.values) allLevels.add(v.toFixed(2))
  const sortedLevels = [...allLevels].sort((a, b) => Number(a) - Number(b))

  const countIn = (values: number[], label: string): number =>
    values.filter(v => v.toFixed(2) === label).length

  const bins: ThinnessBin[] = sortedLevels.map(label => ({
    label,
    maxEntropyPct: (countIn(maxEntropy.values, label) / sampleSize.value) * 100,
    uniformPct: (countIn(uniform.values, label) / sampleSize.value) * 100,
    randomMstPct: (countIn(randomMst.values, label) / sampleSize.value) * 100,
  }))

  // Independent single draw (seed + 10000) to avoid best-of-N selection bias in FIG. 27.
  const singleDraw = wilsonSample(CITY_COUNT, data.fitted, mulberry32(seed.value + 10_000))
  const singleDrawThinness = thinness(singleDraw, data.reference, CITY_COUNT)
  const singleCutPoints = allCutRatios(singleDraw, data.reference, CITY_COUNT)
  const bestCutPoints = allCutRatios(maxEntropy.bestTree, data.reference, CITY_COUNT)

  return {
    maxEntropy,
    uniform,
    randomMst,
    greedyThinness,
    bfsThinness,
    bins,
    singleDrawThinness,
    singleCutPoints,
    bestCutPoints,
  }
})

const scaled = computed(() => (activeData.value?.points ?? []).map(p => ({
  x: 26 + p.x * (WIDTH - 52),
  y: 24 + p.y * (HEIGHT - 48),
})))

const bestTreeKeys = computed(() => new Set(
  (experiment.value?.maxEntropy.bestTree ?? []).map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`)),
))

function isEdgeInBest(u: number, v: number): boolean {
  return bestTreeKeys.value.has(u < v ? `${u}-${v}` : `${v}-${u}`)
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null

async function solveAtsp(): Promise<void> {
  if (typeof Worker === 'undefined') {
    solverState.value = 'unsupported'
    sourceId.value = 'skewed-grid'
    return
  }
  solverState.value = 'solving'
  try {
    solver ??= await createSolver()
    const hk = await solver.solve(buildHeldKarpLp(cost, solver), {
      msglev: solver.GLP_MSG_OFF,
    })
    if (hk.result.status !== solver.GLP_OPT) {
      throw new Error(`Held-Karp LP finished with status ${hk.result.status}`)
    }
    const shadow = symmetrizedShadow(extractArcs(hk.result.vars))
    const targets = scaleShadowToTreePolytope(CITY_COUNT, shadow)
    const fit = fitMaxEntropyMarginals(CITY_COUNT, targets, {
      method: 'multiplicative',
      stepSize: 0.6,
    })
    atspShadow.value = shadow
    atspFitted.value = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
    solverState.value = 'done'
  }
  catch (error) {
    solverState.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

onMounted(solveAtsp)
onBeforeUnmount(() => {
  solver?.terminate()
  solver = null
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Sampled thinness distribution experiment">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 26</span>
      <span>COMPARING TREE SAMPLERS AND BASELINES</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="sourceId === 'atsp-shadow'"
        :class="sourceId === 'atsp-shadow' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="sourceId = 'atsp-shadow'"
      >
        8-city ATSP shadow
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="sourceId === 'skewed-grid'"
        :class="sourceId === 'skewed-grid' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="sourceId = 'skewed-grid'"
      >
        Skewed 2x4 grid
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="sourceId === 'ring-chords'"
        :class="sourceId === 'ring-chords' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="sourceId = 'ring-chords'"
      >
        Ring with chords
      </Button>

      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

      <span class="text-xs text-muted-foreground">Draws N:</span>
      <Button
        v-for="count in SAMPLE_SIZES"
        :key="count"
        variant="outline"
        size="sm"
        :aria-pressed="sampleSize === count"
        :class="sampleSize === count ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="sampleSize = count"
      >
        {{ count }}
      </Button>

      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

      <span class="text-xs text-muted-foreground">Seed:</span>
      <Button variant="outline" size="sm" :disabled="seed <= 1" aria-label="Previous seed" @click="seed -= 1">
        -
      </Button>
      <span class="min-w-7 text-center font-mono text-xs text-foreground">{{ seed }}</span>
      <Button variant="outline" size="sm" aria-label="Next seed" @click="seed += 1">
        +
      </Button>
    </div>

    <template v-if="experiment && activeData">
      <div class="mt-5 grid items-center gap-6 lg:grid-cols-[1.25fr_1fr]">
        <ThinnessHistogramChart :bins="experiment.bins" />

        <div class="flex flex-col gap-2">
          <p class="text-[10px] font-medium tracking-[0.16em] text-muted-foreground">
            THINNEST SAMPLED TREE (α = {{ experiment.maxEntropy.min.toFixed(2) }})
          </p>
          <svg
            class="mx-auto block w-full max-w-90"
            :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
            role="img"
            aria-label="The thinnest spanning tree found across the max-entropy Wilson
              draws, with its worst cut highlighted."
          >
            <g stroke-linecap="round">
              <line
                v-for="edge in activeData.reference"
                :key="`st-${edge.u}-${edge.v}`"
                :x1="scaled[edge.u]!.x"
                :y1="scaled[edge.u]!.y"
                :x2="scaled[edge.v]!.x"
                :y2="scaled[edge.v]!.y"
                :stroke="isEdgeInBest(edge.u, edge.v)
                  ? (experiment.maxEntropy.bestTreeWorstCut.inS[edge.u] !== experiment.maxEntropy.bestTreeWorstCut.inS[edge.v] ? '#b8512c' : '#292b28')
                  : '#e5e4dc'"
                :stroke-width="isEdgeInBest(edge.u, edge.v) ? 2.8 : 1.1"
              />
            </g>
            <g>
              <g v-for="(p, i) in scaled" :key="i">
                <circle
                  :cx="p.x"
                  :cy="p.y"
                  :r="NODE_RADIUS"
                  :fill="experiment.maxEntropy.bestTreeWorstCut.inS[i] ? '#b8512c' : '#f7f6f2'"
                  :stroke="experiment.maxEntropy.bestTreeWorstCut.inS[i] ? '#b8512c' : '#292b28'"
                  stroke-width="1.5"
                />
                <text
                  :x="p.x"
                  :y="p.y + 3.5"
                  text-anchor="middle"
                  font-size="10.5"
                  font-weight="600"
                  :fill="experiment.maxEntropy.bestTreeWorstCut.inS[i] ? '#f7f6f2' : '#292b28'"
                >{{ cityLabel(i) }}</text>
              </g>
            </g>
          </svg>
          <p class="text-center text-[11px] text-muted-foreground">
            Filled cities show this tree's worst cut ({{ experiment.maxEntropy.bestTreeWorstCut.treeCrossings }}
            crossings / {{ experiment.maxEntropy.bestTreeWorstCut.mass.toFixed(2) }} mass).
          </p>
        </div>
      </div>

      <div class="mt-6 overflow-x-auto border-t pt-4">
        <table class="w-full border-collapse text-left text-xs">
          <thead>
            <tr class="border-b text-[10px] tracking-[0.14em] text-muted-foreground">
              <th class="py-2 pr-4 font-medium">METHOD</th>
              <th class="py-2 pr-4 font-medium">MIN α</th>
              <th class="py-2 pr-4 font-medium">MEDIAN α</th>
              <th class="py-2 pr-4 font-medium">MEAN α</th>
              <th class="py-2 font-medium">95TH PCT α</th>
            </tr>
          </thead>
          <tbody>
            <tr class="border-b font-medium text-foreground">
              <td class="py-2 pr-4 text-primary">Max-entropy (λ*)</td>
              <td class="py-2 pr-4 font-mono text-primary">{{ experiment.maxEntropy.min.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.maxEntropy.median.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.maxEntropy.mean.toFixed(3) }}</td>
              <td class="py-2 font-mono">{{ experiment.maxEntropy.p95.toFixed(3) }}</td>
            </tr>
            <tr class="border-b text-muted-foreground">
              <td class="py-2 pr-4 text-foreground">Uniform (λ = 1)</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.uniform.min.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.uniform.median.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.uniform.mean.toFixed(3) }}</td>
              <td class="py-2 font-mono">{{ experiment.uniform.p95.toFixed(3) }}</td>
            </tr>
            <tr class="border-b text-muted-foreground">
              <td class="py-2 pr-4 text-foreground">Random MST</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.randomMst.min.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.randomMst.median.toFixed(3) }}</td>
              <td class="py-2 pr-4 font-mono">{{ experiment.randomMst.mean.toFixed(3) }}</td>
              <td class="py-2 font-mono">{{ experiment.randomMst.p95.toFixed(3) }}</td>
            </tr>
            <tr class="border-b text-muted-foreground">
              <td class="py-2 pr-4 text-foreground">Greedy max-weight (deterministic)</td>
              <td class="py-2 pr-4 font-mono" colspan="4">{{ experiment.greedyThinness.toFixed(3) }}</td>
            </tr>
            <tr class="border-b text-muted-foreground">
              <td class="py-2 pr-4 text-foreground">BFS from A (deterministic)</td>
              <td class="py-2 pr-4 font-mono" colspan="4">{{ experiment.bfsThinness.toFixed(3) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
        Exact thinness is evaluated across all 127 cuts for each of the {{ sampleSize }}
        independent draws per randomised method (seed {{ seed }}). Here Random MST denotes
        Kruskal's minimum spanning tree on i.i.d. Uniform(0, 1) edge weights. Note the
        distinction between single-sample behaviour (mean, median, and 95th percentile)
        and best-of-N selection (min α). Findings are specific to these 8-vertex test
        instances and do not imply universal superiority of any sampler across all graphs.
      </p>
    </template>

    <template v-else>
      <p v-if="solverState === 'solving'" class="mt-5 text-sm text-muted-foreground" role="status">
        Solving the Held-Karp LP, fitting λ*, and sampling spanning trees…
      </p>
      <p v-else-if="solverState === 'error'" class="mt-5 text-sm text-destructive" role="alert">
        The solver failed: {{ errorMessage }}
        <Button variant="link" class="h-auto px-1" @click="solveAtsp">Try again</Button>
      </p>
    </template>
  </div>

  <!-- FIG. 27: Cut weight versus overload ratio across all 127 cuts -->
  <figure
    v-if="experiment"
    class="figure-panel"
    aria-label="Cut weight versus overload ratio scatter plot"
  >
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 27</span>
      <span>CUT WEIGHT VERSUS OVERLOAD RATIO</span>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <span class="text-xs text-muted-foreground">Tree plotted:</span>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="scatterTreeMode === 'single'"
        :class="scatterTreeMode === 'single' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="scatterTreeMode = 'single'"
      >
        Single independent sample (unbiased)
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="scatterTreeMode === 'best'"
        :class="scatterTreeMode === 'best' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="scatterTreeMode = 'best'"
      >
        Best of {{ sampleSize }} draws (selected)
      </Button>
    </div>
    <CutOverloadScatterChart
      class="mt-3"
      :points="scatterTreeMode === 'single' ? experiment.singleCutPoints : experiment.bestCutPoints"
      :expected-ratio="1 - 1 / CITY_COUNT"
      :thinness-value="scatterTreeMode === 'single' ? experiment.singleDrawThinness : experiment.maxEntropy.min"
    />
    <figcaption class="mt-3 text-xs leading-relaxed text-muted-foreground">
      All 127 proper cuts of a single independent maximum-entropy draw (seed {{ seed + 10000 }},
      avoiding best-of-N selection bias; toggle above to compare with the thinnest selected
      tree). Large cuts cluster tightly around the expected ratio 1 - 1/n = 0.875, while
      the largest overload ratios occur on the smallest cuts.
    </figcaption>
  </figure>
</template>

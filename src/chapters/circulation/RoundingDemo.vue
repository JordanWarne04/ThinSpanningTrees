<script setup lang="ts">
import { Pause, Play, RotateCcw } from '@lucide/vue'
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  buildCandidateTrees,
  buildMinCostCirculationLp,
  degreeImbalances,
  directedEulerianCircuit,
  extractCirculation,
  orientTreeCheapest,
  shortcutCircuit,
  theoreticalBound,
  type CirculationSolution,
  type OrientedArc,
  type VertexImbalance,
} from '@/algorithms/circulation'
import { optimalTour } from '@/algorithms/exactTour'
import { buildHeldKarpLp, extractArcs, type ArcValue } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure } from '@/algorithms/instance'
import type { Edge } from '@/algorithms/mst'
import { symmetrizedShadow, thinness } from '@/algorithms/thinness'
import { Button } from '@/components/ui/button'
import { createSolver } from '@/lib/solver'
import GuaranteesChart, { type GuaranteePoint } from './GuaranteesChart.vue'
import RoundingGraph from './RoundingGraph.vue'

const SEED = 37
const CITY_COUNT = 8

const STEPS = [
  { label: '1. LP shadow', summary: 'Solve the Held-Karp LP on the metric closure of our eight-city instance. Dark arcs carry 1; terracotta arcs carry 0.5.' },
  { label: '2. Spanning tree', summary: 'Pick a spanning tree T and measure its thinness alpha against the symmetrized shadow z(u, v) = x*(u, v) + x*(v, u).' },
  { label: '3. Orient cheapest', summary: 'Direct every tree edge in whichever direction costs less, producing an oriented spanning tree with cost beta times LP.' },
  { label: '4. Imbalance', summary: 'At each city, compare outgoing minus incoming tree arcs. Positive badges have excess departures; negative badges have excess arrivals.' },
  { label: '5. Circulation', summary: 'Solve the min-cost circulation LP with GLPK, keeping every tree arc. Total unimodularity yields integer augmentation arcs (dashed terracotta).' },
  { label: '6. Eulerian walk', summary: 'Every city now has equal in-degree and out-degree, so a directed Eulerian circuit visits every city and traverses every arc once.' },
  { label: '7. Shortcut tour', summary: 'Walk the circuit and skip already-visited cities. By the directed triangle inequality, shortcutting can only reduce total cost.' },
] as const

interface TreeRun {
  id: string
  name: string
  edges: Edge[]
  alpha: number
  oriented: OrientedArc[]
  imbalances: VertexImbalance[]
  circulation: CirculationSolution
  circuit: number[]
  tour: { order: number[], cost: number }
  beta: number
  factor: number
  bound: number
}

type State = 'solving' | 'done' | 'unsupported' | 'error'

const state = ref<State>('solving')
const errorMessage = ref('')
const step = ref(0)
const selectedTreeId = ref('hugs-shadow')
const lpOpt = ref(0)
const lpArcs = ref<ArcValue[]>([])
const runs = ref<TreeRun[]>([])

const raw = generateInstance(CITY_COUNT, SEED)
const cost = metricClosure(raw.cost)
const exactOpt = optimalTour(cost)

const activeRun = computed(() =>
  runs.value.find(r => r.id === selectedTreeId.value) ?? runs.value[0] ?? null)

const maxCirculationCost = computed(() =>
  Math.max(...runs.value.map(r => r.circulation.totalCost), exactOpt.cost, 1))

const guaranteePoints = computed<GuaranteePoint[]>(() => runs.value.map(run => ({
  name: run.name,
  actualRatio: lpOpt.value > 0 ? run.tour.cost / lpOpt.value : 0,
  boundRatio: run.factor,
})))

function barPct(value: number): string {
  return `${((value / (maxCirculationCost.value * 1.06)) * 100).toFixed(2)}%`
}

function aboveOptPct(tourCost: number): string {
  return (((tourCost / exactOpt.cost) - 1) * 100).toFixed(1)
}

const reducedMotion = usePreferredReducedMotion()
const walkProgress = ref(0)
const playing = ref(false)

const { pause, resume } = useIntervalFn(
  () => {
    const maxStep = (activeRun.value?.circuit.length ?? 1) - 1
    if (walkProgress.value >= maxStep) {
      pause()
      playing.value = false
      return
    }
    walkProgress.value += 1
  },
  650,
  { immediate: false },
)

function resetWalk(autoPlay: boolean): void {
  pause()
  const maxStep = (activeRun.value?.circuit.length ?? 1) - 1
  if (reducedMotion.value === 'reduce') {
    walkProgress.value = maxStep
    playing.value = false
    return
  }
  walkProgress.value = 0
  if (autoPlay && maxStep > 0) {
    playing.value = true
    resume()
  }
  else {
    playing.value = false
  }
}

function togglePlay(): void {
  const maxStep = (activeRun.value?.circuit.length ?? 1) - 1
  if (playing.value) {
    pause()
    playing.value = false
    return
  }
  if (walkProgress.value >= maxStep) {
    walkProgress.value = 0
  }
  playing.value = true
  resume()
}

watch(step, (next) => {
  if (next === 5) {
    resetWalk(true)
  }
  else {
    pause()
    playing.value = false
  }
})

watch(selectedTreeId, () => {
  if (step.value === 5) {
    resetWalk(true)
  }
})

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null

async function computeAll(): Promise<void> {
  if (typeof Worker === 'undefined') {
    state.value = 'unsupported'
    return
  }
  state.value = 'solving'
  try {
    solver ??= await createSolver()
    const hkOutcome = await solver.solve(buildHeldKarpLp(cost, solver), {
      msglev: solver.GLP_MSG_OFF,
    })
    if (hkOutcome.result.status !== solver.GLP_OPT) {
      throw new Error(`Held-Karp LP finished with status ${hkOutcome.result.status}`)
    }

    const zOpt = hkOutcome.result.z
    const arcs = extractArcs(hkOutcome.result.vars)
    const shadow = symmetrizedShadow(arcs)
    const candidates = buildCandidateTrees(CITY_COUNT, cost, shadow)

    const computedRuns: TreeRun[] = []
    for (const candidate of candidates) {
      const alpha = thinness(candidate.edges, shadow, CITY_COUNT)
      const oriented = orientTreeCheapest(candidate.edges, cost)
      const imbalances = degreeImbalances(CITY_COUNT, oriented)
      const circLp = buildMinCostCirculationLp(CITY_COUNT, cost, oriented, solver)
      const circOutcome = await solver.solve(circLp, { msglev: solver.GLP_MSG_OFF })
      if (circOutcome.result.status !== solver.GLP_OPT) {
        throw new Error(`Circulation LP failed for ${candidate.name}`)
      }
      const circulation = extractCirculation(CITY_COUNT, circOutcome.result.vars, oriented, cost)
      const circuit = directedEulerianCircuit(CITY_COUNT, circulation.arcs, 0)
      const tour = shortcutCircuit(circuit, cost)
      const { beta, factor, bound } = theoreticalBound(alpha, circulation.treeCost, zOpt)

      computedRuns.push({
        id: candidate.id,
        name: candidate.name,
        edges: candidate.edges,
        alpha,
        oriented,
        imbalances,
        circulation,
        circuit,
        tour,
        beta,
        factor,
        bound,
      })
    }

    lpOpt.value = zOpt
    lpArcs.value = arcs
    runs.value = computedRuns
    state.value = 'done'
  }
  catch (error) {
    state.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

onMounted(computeAll)
onBeforeUnmount(() => {
  pause()
  solver?.terminate()
  solver = null
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive thin-tree rounding walkthrough">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 11</span>
      <span>FROM SHADOW TO TOUR</span>
    </div>

    <template v-if="state === 'done' && activeRun">
      <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Rounding step">
        <Button
          v-for="(item, index) in STEPS"
          :key="item.label"
          variant="outline"
          size="sm"
          :aria-pressed="step === index"
          :class="step === index ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
          @click="step = index"
        >
          {{ item.label }}
        </Button>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Spanning tree">
        <span class="text-xs text-muted-foreground">Tree:</span>
        <Button
          v-for="run in runs"
          :key="run.id"
          variant="outline"
          size="sm"
          :aria-pressed="selectedTreeId === run.id"
          :class="selectedTreeId === run.id ? 'border-foreground/40 bg-secondary text-foreground' : ''"
          @click="selectedTreeId = run.id"
        >
          {{ run.name }}
          <span class="font-mono text-[10px] opacity-70">{{ run.alpha.toFixed(2) }}</span>
        </Button>
      </div>

      <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
        {{ STEPS[step]!.summary }}
      </p>

      <div class="mt-2 flex flex-wrap items-center gap-5 text-[11px] text-muted-foreground" aria-hidden="true">
        <span class="inline-flex items-center gap-2">
          <span class="inline-block h-0.5 w-5 bg-foreground" />
          Tree arcs
        </span>
        <span class="inline-flex items-center gap-2">
          <span class="inline-block h-0.5 w-5 border-t-2 border-dashed border-primary" />
          Purchased arcs
        </span>
      </div>

      <div v-if="step === 5" class="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" @click="togglePlay">
          <Pause v-if="playing" class="size-3.5" aria-hidden="true" />
          <Play v-else class="size-3.5" aria-hidden="true" />
          {{ playing ? 'Pause' : 'Play' }}
        </Button>
        <Button variant="outline" size="sm" @click="resetWalk(false)">
          <RotateCcw class="size-3.5" aria-hidden="true" />
          Restart
        </Button>
        <span class="font-mono text-xs text-muted-foreground">
          Arc {{ walkProgress }} / {{ activeRun.circuit.length - 1 }}
          ({{ activeRun.circuit.slice(0, walkProgress + 1).map(cityLabel).join(' → ') }})
        </span>
      </div>

      <RoundingGraph
        :step="step"
        :points="raw.points"
        :cost="cost"
        :lp-arcs="lpArcs"
        :tree-edges="activeRun.edges"
        :oriented="activeRun.oriented"
        :imbalances="activeRun.imbalances"
        :augmentation="activeRun.circulation.augmentation"
        :circuit="activeRun.circuit"
        :walk-progress="walkProgress"
        :tour-order="activeRun.tour.order"
      />

      <dl class="stat-grid sm:grid-cols-4">
        <div>
          <dt class="stat-label">THINNESS α</dt>
          <dd class="stat-value">{{ activeRun.alpha.toFixed(2) }}</dd>
        </div>
        <div>
          <dt class="stat-label">TREE / AUGMENTATION</dt>
          <dd class="stat-value">
            {{ activeRun.circulation.treeCost }} + {{ activeRun.circulation.augmentationCost }}
          </dd>
        </div>
        <div>
          <dt class="stat-label">FINAL TOUR</dt>
          <dd class="stat-value text-primary">{{ activeRun.tour.cost }}</dd>
        </div>
        <div>
          <dt class="stat-label">(2α + β) BOUND</dt>
          <dd class="stat-value">{{ activeRun.bound.toFixed(0) }}</dd>
        </div>
      </dl>

      <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
        Computed live on the metric closure of the eight-city instance from chapter 04
        (LP optimum {{ lpOpt.toFixed(1) }}, exact optimal tour {{ exactOpt.cost }}).
        The circulation LP admits an integral optimal basic solution. GLPK computes it
        numerically, and integrality is verified.
      </p>
    </template>

    <template v-else>
      <p v-if="state === 'solving'" class="mt-5 text-sm text-muted-foreground" role="status">
        Solving the Held-Karp LP and min-cost circulations in your browser…
      </p>
      <p v-else-if="state === 'unsupported'" class="mt-5 text-sm text-muted-foreground">
        The in-browser solver needs Web Worker support, which this environment does not provide.
      </p>
      <p v-else class="mt-5 text-sm text-destructive" role="alert">
        The solver failed: {{ errorMessage }}
        <Button variant="link" class="h-auto px-1" @click="computeAll">Try again</Button>
      </p>
    </template>
  </div>

  <!-- FIG. 12: Visual and tabular experimental comparison across all four spanning trees -->
  <div
    v-if="state === 'done' && runs.length > 0"
    class="figure-panel"
    role="group"
    aria-label="Experimental comparison of spanning trees on the same instance"
  >
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 12</span>
      <span>THE PRICE OF TURNING A TREE INTO A TOUR</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-5 text-[11px] text-muted-foreground">
      <span class="inline-flex items-center gap-2">
        <span class="inline-block size-2.5 rounded-[2px] bg-foreground" />
        Tree cost
      </span>
      <span class="inline-flex items-center gap-2">
        <span class="inline-block size-2.5 rounded-[2px] bg-[#d88c6c]" />
        Augmentation
      </span>
      <span class="inline-flex items-center gap-2">
        <span class="inline-block size-2 rotate-45 bg-primary" />
        Final tour (after shortcutting)
      </span>
      <span class="inline-flex items-center gap-2">
        <span class="inline-block h-3 border-l border-dashed border-muted-foreground" />
        Optimal tour ({{ exactOpt.cost }})
      </span>
    </div>

    <div class="relative mt-5 flex flex-col gap-4">
      <div
        class="pointer-events-none absolute top-0 bottom-0 z-10 border-l border-dashed border-muted-foreground/70"
        :style="{ left: barPct(exactOpt.cost) }"
        aria-hidden="true"
      />
      <button
        v-for="run in runs"
        :key="`bar-${run.id}`"
        type="button"
        class="group flex w-full flex-col gap-1.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-secondary/70"
        :class="selectedTreeId === run.id ? 'bg-secondary/60' : ''"
        @click="selectedTreeId = run.id"
      >
        <div class="flex items-baseline justify-between gap-2 text-xs">
          <span class="font-medium text-foreground">
            {{ run.name }}
            <span class="ml-1.5 font-mono text-[11px] font-normal text-muted-foreground">
              α = {{ run.alpha.toFixed(2) }}
            </span>
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            {{ run.circulation.totalCost }} before shortcutting
          </span>
        </div>
        <div class="relative h-4 w-full rounded-sm bg-secondary">
          <div
            class="absolute inset-y-0 left-0 rounded-l-sm bg-foreground"
            :style="{ width: barPct(run.circulation.treeCost) }"
          />
          <div
            class="absolute inset-y-0 rounded-r-sm bg-[#d88c6c]"
            :style="{
              left: barPct(run.circulation.treeCost),
              width: barPct(run.circulation.augmentationCost),
            }"
          />
          <span
            class="absolute top-1/2 z-20 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-background bg-primary"
            :style="{ left: barPct(run.tour.cost) }"
            :title="`Final tour: ${run.tour.cost}`"
          />
        </div>
        <div class="text-[11px] text-muted-foreground">
          Final tour:
          <strong class="font-mono font-medium text-primary">{{ run.tour.cost }}</strong>,
          {{ aboveOptPct(run.tour.cost) }}% above optimum
        </div>
      </button>
    </div>

    <div class="mt-6 overflow-x-auto border-t pt-4">
      <table class="w-full border-collapse text-left text-xs">
        <thead>
          <tr class="border-b text-[10px] tracking-[0.14em] text-muted-foreground">
            <th class="py-2 pr-4 font-medium">TREE</th>
            <th class="py-2 pr-4 font-medium">THINNESS α</th>
            <th class="py-2 pr-4 font-medium">TREE COST</th>
            <th class="py-2 pr-4 font-medium">AUGMENTATION</th>
            <th class="py-2 pr-4 font-medium">FINAL TOUR</th>
            <th class="py-2 font-medium">(2α + β) LP</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="run in runs"
            :key="run.id"
            class="cursor-pointer border-b transition-colors hover:bg-secondary/70"
            :class="selectedTreeId === run.id ? 'bg-secondary/60 font-medium text-foreground' : 'text-muted-foreground'"
            @click="selectedTreeId = run.id"
          >
            <td class="py-2.5 pr-4 text-foreground">{{ run.name }}</td>
            <td class="py-2.5 pr-4 font-mono">{{ run.alpha.toFixed(2) }}</td>
            <td class="py-2.5 pr-4 font-mono">{{ run.circulation.treeCost }}</td>
            <td class="py-2.5 pr-4 font-mono">{{ run.circulation.augmentationCost }}</td>
            <td class="py-2.5 pr-4 font-mono text-primary">{{ run.tour.cost }}</td>
            <td class="py-2.5 font-mono">{{ run.bound.toFixed(0) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Reference benchmarks on this instance: Held-Karp LP optimum
      <strong class="font-medium text-foreground">{{ lpOpt.toFixed(1) }}</strong>,
      exact optimal tour
      <strong class="font-medium text-foreground">{{ exactOpt.cost }}</strong>.
      Click any bar or row to inspect that tree in FIG. 11.
    </p>
  </div>

  <div v-if="state === 'done' && runs.length > 0" class="chapter-prose mt-8">
    <p>Three things stand out in these measurements:</p>
    <ul class="flex flex-col gap-2.5 pl-5 text-[15px] leading-7 text-muted-foreground list-disc">
      <li>
        <strong class="text-foreground">Thinness is not everything.</strong>
        The Global MST produces a tour just as good as the best support-restricted tree
        despite being thicker.
      </li>
      <li>
        <strong class="text-foreground">Shortcutting matters enormously.</strong>
        For the shadow-hugging tree, the cost drops from
        <span class="font-mono text-foreground">{{ runs[0]!.circulation.totalCost }}</span>
        to
        <span class="font-mono text-foreground">{{ runs[0]!.tour.cost }}</span>
        simply by skipping repeated visits.
      </li>
      <li>
        <strong class="text-foreground">The theoretical guarantee is conservative.</strong>
        The observed tours are only
        {{ Math.round(Math.min(...runs.map(r => (r.tour.cost / exactOpt.cost - 1) * 100))) }}%
        to
        {{ Math.round(Math.max(...runs.map(r => (r.tour.cost / exactOpt.cost - 1) * 100))) }}%
        above optimum, whereas the worst-case bounds are considerably larger.
      </li>
    </ul>
  </div>

  <!-- FIG. 13: Guarantees versus reality -->
  <figure
    v-if="state === 'done' && runs.length > 0"
    class="figure-panel"
    aria-label="Guarantees versus reality chart"
  >
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 13</span>
      <span>GUARANTEES VERSUS REALITY</span>
    </div>
    <GuaranteesChart class="mt-3" :points="guaranteePoints" />
    <figcaption class="mt-3 text-xs leading-relaxed text-muted-foreground">
      Computed from the four trees above. The guarantee protects against worst-case
      instances; it does not attempt to predict the observed cost.
    </figcaption>
  </figure>
</template>

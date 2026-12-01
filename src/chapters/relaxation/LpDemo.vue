<script setup lang="ts">
import { RefreshCw, Route } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { optimalTour } from '@/algorithms/exactTour'
import { buildHeldKarpLp, extractArcs, isFractional, type ArcValue } from '@/algorithms/heldKarpLp'
import { generateInstance } from '@/algorithms/instance'
import { Button } from '@/components/ui/button'
import { createSolver } from '@/lib/solver'
import LpGraph from './LpGraph.vue'

/**
 * For random geometric instances of this size, the Held-Karp optimum is
 * usually integral: the LP finds a genuine tour on its own, which makes a
 * dull picture. These seeds were found by an offline search and all produce
 * a fractional optimum with a strictly positive gap, so every new instance
 * shows the LP hedging.
 */
const FRACTIONAL_SEEDS = [
  37, 54, 84, 107, 148, 186, 194, 197, 236, 303, 312, 329, 364, 367, 382,
  402, 439, 464, 465, 473, 551, 577, 615, 640, 643, 674, 700, 769, 770,
  772, 797, 803, 827, 845, 931, 944, 1056, 1057, 1058, 1096,
]
const CITY_COUNT = 8

type DemoState = 'solving' | 'done' | 'unsupported' | 'error'

const seed = ref(FRACTIONAL_SEEDS[0]!)
const state = ref<DemoState>('solving')
const errorMessage = ref('')
const arcs = ref<ArcValue[] | null>(null)
const lpValue = ref<number | null>(null)
const showTour = ref(false)

const instance = computed(() => generateInstance(CITY_COUNT, seed.value))
const best = computed(() => optimalTour(instance.value.cost))

const fractionalCount = computed(() =>
  (arcs.value ?? []).filter(arc => isFractional(arc.value)).length)
const gapPercent = computed(() => {
  if (lpValue.value === null || lpValue.value <= 0) {
    return null
  }
  return ((best.value.cost / lpValue.value) - 1) * 100
})

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null
let requestId = 0

async function solve(): Promise<void> {
  if (typeof Worker === 'undefined') {
    state.value = 'unsupported'
    return
  }
  const current = requestId += 1
  state.value = 'solving'
  arcs.value = null
  lpValue.value = null
  try {
    solver ??= await createSolver()
    const lp = buildHeldKarpLp(instance.value.cost, solver)
    const outcome = await solver.solve(lp, { msglev: solver.GLP_MSG_OFF })
    if (current !== requestId) {
      return
    }
    if (outcome.result.status !== solver.GLP_OPT) {
      throw new Error(`solver finished with status ${outcome.result.status}`)
    }
    lpValue.value = outcome.result.z
    arcs.value = extractArcs(outcome.result.vars)
    state.value = 'done'
  }
  catch (error) {
    if (current === requestId) {
      state.value = 'error'
      errorMessage.value = error instanceof Error ? error.message : String(error)
    }
  }
}

/** Jump to another known hedging instance (never repeats the current one). */
function reroll(): void {
  const candidates = FRACTIONAL_SEEDS.filter(s => s !== seed.value)
  seed.value = candidates[Math.floor(Math.random() * candidates.length)]!
}

watch(seed, solve)
onMounted(solve)
onBeforeUnmount(() => {
  requestId += 1
  solver?.terminate()
  solver = null
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive Held-Karp relaxation demo">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 05</span>
      <span>FRACTIONS OF A JOURNEY</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <Button variant="outline" size="sm" :disabled="state === 'solving'" @click="reroll">
        <RefreshCw class="size-3.5" aria-hidden="true" />
        New instance
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="showTour"
        :class="showTour ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="showTour = !showTour"
      >
        <Route class="size-3.5" aria-hidden="true" />
        {{ showTour ? 'Hide best tour' : 'Show best tour' }}
      </Button>
      <span v-if="state === 'solving'" class="text-xs text-muted-foreground" role="status">
        solving the relaxation…
      </span>
    </div>

    <p v-if="state === 'unsupported'" class="mt-6 text-sm text-muted-foreground">
      The in-browser solver needs Web Worker support, which this environment does not provide.
    </p>
    <p v-else-if="state === 'error'" class="mt-6 text-sm text-destructive" role="alert">
      The solver failed: {{ errorMessage }}
      <Button variant="link" class="h-auto px-1" @click="solve">Try again</Button>
    </p>

    <LpGraph
      class="mx-auto mt-2 w-full max-w-130"
      :points="instance.points"
      :cost="instance.cost"
      :arcs="arcs"
      :tour="best.order"
      :show-tour="showTour"
    />

    <dl class="stat-grid sm:grid-cols-4">
      <div>
        <dt class="stat-label">LP OPTIMUM</dt>
        <dd class="stat-value">{{ lpValue === null ? '…' : lpValue.toFixed(1) }}</dd>
      </div>
      <div>
        <dt class="stat-label">BEST TOUR</dt>
        <dd class="stat-value">{{ best.cost }}</dd>
      </div>
      <div>
        <dt class="stat-label">GAP</dt>
        <dd class="stat-value text-primary">
          {{ gapPercent === null ? '…' : `+${gapPercent.toFixed(1)} %` }}
        </dd>
      </div>
      <div>
        <dt class="stat-label">FRACTIONAL ARCS</dt>
        <dd class="stat-value">{{ arcs === null ? '…' : fractionalCount }}</dd>
      </div>
    </dl>

    <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
      Eight cities on a complete directed graph: every pair is joined by two roads, one
      in each direction (the faint arcs), and travelling uphill costs extra, so the costs
      are asymmetric.
      All 2⁸&nbsp;−&nbsp;2&nbsp;=&nbsp;254 cut constraints are enumerated and the LP is
      solved exactly by GLPK compiled to WebAssembly, in a Web Worker, in your browser.
      Only the roads the relaxation actually uses are drawn in full, labelled with their
      cost. Dark arcs carry a full unit;
      <span class="text-primary">terracotta arcs</span> show the fraction they carry
      times their cost. The soft band is the true optimal tour, found by branch and
      bound, a luxury that exists only at this size. Note that the band and the arrows
      answer different questions: the arrows show where the relaxation places its
      fractions, while the band may travel roads the relaxation left empty. That
      disagreement is exactly the gap. Fairness note: on most random instances this
      small, the relaxation finds a genuine tour outright, so the instances here are
      drawn from a curated set where it genuinely hedges.
    </p>
  </div>
</template>

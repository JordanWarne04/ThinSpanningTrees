<script setup lang="ts">
import { Pause, Play, RotateCcw } from '@lucide/vue'
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure, type Point } from '@/algorithms/instance'
import {
  fitMaxEntropyMarginals,
  scaleShadowToTreePolytope,
  type FittingMethod,
  type FittingResult,
  type TargetEdge,
} from '@/algorithms/maxEntropy'
import { symmetrizedShadow } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { createSolver } from '@/lib/solver'
import FittingConvergenceChart from './FittingConvergenceChart.vue'

const SEED = 37
const CITY_COUNT = 8
const WIDTH = 500
const HEIGHT = 340
const NODE_RADIUS = 13

const raw = generateInstance(CITY_COUNT, SEED)
const cost = metricClosure(raw.cost)

/** Instant 2x4 grid preset with skewed target marginals summing to 7.00. */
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

const INIT_SEEDS = [
  { seed: 0, label: 'Uniform (λ = 1)' },
  { seed: 1, label: 'Random seed 1' },
  { seed: 2, label: 'Random seed 2' },
] as const

type SourceId = 'atsp-shadow' | 'skewed-grid'
type LabelMode = 'marginals' | 'lambda'
type SolverState = 'solving' | 'done' | 'unsupported' | 'error'

const sourceId = ref<SourceId>('atsp-shadow')
const method = ref<FittingMethod>('gradient')
const labelMode = ref<LabelMode>('marginals')
const initSeed = ref(0)
const gradStep = ref([2.2])
const multDamp = ref([0.6])
const solverState = ref<SolverState>('solving')
const errorMessage = ref('')
const atspTargets = ref<TargetEdge[] | null>(null)

const activeTargets = computed<TargetEdge[] | null>(() =>
  sourceId.value === 'atsp-shadow' ? atspTargets.value : GRID_TARGETS)

const gradientRun = computed<FittingResult | null>(() => {
  if (!activeTargets.value) {
    return null
  }
  return fitMaxEntropyMarginals(CITY_COUNT, activeTargets.value, {
    method: 'gradient',
    stepSize: gradStep.value[0] ?? 2.2,
    initSeed: initSeed.value,
  })
})

const multiplicativeRun = computed<FittingResult | null>(() => {
  if (!activeTargets.value) {
    return null
  }
  return fitMaxEntropyMarginals(CITY_COUNT, activeTargets.value, {
    method: 'multiplicative',
    stepSize: multDamp.value[0] ?? 0.6,
    initSeed: initSeed.value,
  })
})

const activeResult = computed<FittingResult | null>(() =>
  method.value === 'gradient' ? gradientRun.value : multiplicativeRun.value)

const activePoints = computed<Point[]>(() =>
  sourceId.value === 'atsp-shadow' ? raw.points : GRID_POINTS)

const scaled = computed(() => activePoints.value.map(p => ({
  x: 34 + p.x * (WIDTH - 68),
  y: 28 + p.y * (HEIGHT - 56),
})))

const iteration = ref([0])
const iterIdx = computed(() => {
  const max = Math.max(0, (activeResult.value?.steps.length ?? 1) - 1)
  return Math.min(iteration.value[0] ?? 0, max)
})

const currentStep = computed(() =>
  activeResult.value?.steps[iterIdx.value] ?? null)

const maxIter = computed(() =>
  Math.max(0, (activeResult.value?.steps.length ?? 1) - 1))

const reducedMotion = usePreferredReducedMotion()
const playing = ref(false)

const { pause, resume } = useIntervalFn(
  () => {
    if (iterIdx.value >= maxIter.value) {
      pause()
      playing.value = false
      return
    }
    iteration.value = [iterIdx.value + 1]
  },
  160,
  { immediate: false },
)

function togglePlay(): void {
  if (playing.value) {
    pause()
    playing.value = false
    return
  }
  if (iterIdx.value >= maxIter.value) {
    iteration.value = [0]
  }
  if (reducedMotion.value === 'reduce') {
    iteration.value = [maxIter.value]
    return
  }
  playing.value = true
  resume()
}

function resetIteration(): void {
  pause()
  playing.value = false
  iteration.value = [0]
}

watch([sourceId, method, initSeed, gradStep, multDamp], () => {
  resetIteration()
})

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null

async function solveAtspShadow(): Promise<void> {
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
    atspTargets.value = scaleShadowToTreePolytope(CITY_COUNT, shadow)
    solverState.value = 'done'
  }
  catch (error) {
    solverState.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

function cityLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

/** Blend from calm ink (#292b28) at zero error to terracotta (#b8512c) at large error. */
function residualColor(absError: number): string {
  const t = Math.min(1, absError / 0.18)
  const r = Math.round(41 + (184 - 41) * t)
  const g = Math.round(43 + (81 - 43) * t)
  const b = Math.round(40 + (44 - 40) * t)
  return `rgb(${r}, ${g}, ${b})`
}

function edgeWidth(weight: number): number {
  const logScale = Math.log10(Math.max(0.05, weight) + 1)
  return Math.min(5.2, Math.max(1.3, 1.5 + 2.4 * logScale))
}

function edgeMidpoint(u: number, v: number): { x: number, y: number } {
  const a = scaled.value[u]!
  const b = scaled.value[v]!
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

onMounted(solveAtspShadow)
onBeforeUnmount(() => {
  pause()
  solver?.terminate()
  solver = null
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive maximum-entropy marginal fitting">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 22</span>
      <span>GRADIENT DESCENT VERSUS MULTIPLICATIVE SCALING</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Target instance">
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
      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="method === 'gradient'"
        :class="method === 'gradient' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="method = 'gradient'"
      >
        Gradient descent
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="method === 'multiplicative'"
        :class="method === 'multiplicative' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="method = 'multiplicative'"
      >
        Multiplicative scaling
      </Button>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Initial condition and labels">
      <span class="text-xs text-muted-foreground">Start:</span>
      <Button
        v-for="init in INIT_SEEDS"
        :key="init.seed"
        variant="outline"
        size="sm"
        :aria-pressed="initSeed === init.seed"
        :class="initSeed === init.seed ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="initSeed = init.seed"
      >
        {{ init.label }}
      </Button>
      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="labelMode === 'marginals'"
        :class="labelMode === 'marginals' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="labelMode = 'marginals'"
      >
        Labels: q / p
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="labelMode === 'lambda'"
        :class="labelMode === 'lambda' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="labelMode = 'lambda'"
      >
        Labels: λ
      </Button>
    </div>

    <template v-if="activeResult && gradientRun && multiplicativeRun && currentStep">
      <div class="mt-4 grid gap-4 rounded-md border bg-secondary/40 px-4 py-3 sm:grid-cols-2">
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <Button variant="outline" size="sm" @click="togglePlay">
                <Pause v-if="playing" class="size-3.5" aria-hidden="true" />
                <Play v-else class="size-3.5" aria-hidden="true" />
                {{ playing ? 'Pause' : 'Run fitting' }}
              </Button>
              <Button variant="outline" size="sm" @click="resetIteration">
                <RotateCcw class="size-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
            <span class="font-mono text-xs text-muted-foreground">
              Iter {{ iterIdx }} / {{ maxIter }}
            </span>
          </div>
          <Slider
            v-model="iteration"
            class="mt-3 mb-1"
            :min="0"
            :max="maxIter"
            :step="1"
            aria-label="Fitting iteration"
          />
        </div>

        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-foreground">
              {{ method === 'gradient' ? 'Learning rate η' : 'Damping factor α' }}
            </span>
            <span class="font-mono text-primary">
              {{ method === 'gradient' ? gradStep[0]!.toFixed(1) : multDamp[0]!.toFixed(2) }}
            </span>
          </div>
          <Slider
            v-if="method === 'gradient'"
            v-model="gradStep"
            class="mt-4 mb-1"
            :min="0.4"
            :max="6.0"
            :step="0.2"
            aria-label="Gradient descent learning rate"
          />
          <Slider
            v-else
            v-model="multDamp"
            class="mt-4 mb-1"
            :min="0.1"
            :max="1.0"
            :step="0.05"
            aria-label="Multiplicative scaling damping"
          />
          <p class="text-[11px] text-muted-foreground">
            {{ method === 'gradient'
              ? 'Too small converges slowly; too large can overshoot and oscillate.'
              : 'Odds-ratio update λ ← λ * (p(1-q) / q(1-p))^α converges in fewer iterations.' }}
          </p>
        </div>
      </div>

      <div class="mt-5 grid items-center gap-6 lg:grid-cols-[1.15fr_1fr]">
        <svg
          class="mx-auto block w-full max-w-125"
          :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
          role="img"
          aria-label="Support graph during maximum-entropy marginal fitting. Edge thickness
            reflects conductance lambda and colour fades from terracotta to dark ink as
            each edge's probability locks onto its target."
        >
          <g stroke-linecap="round">
            <line
              v-for="edge in currentStep.edges"
              :key="`fit-${edge.u}-${edge.v}`"
              :x1="scaled[edge.u]!.x"
              :y1="scaled[edge.u]!.y"
              :x2="scaled[edge.v]!.x"
              :y2="scaled[edge.v]!.y"
              :stroke="residualColor(Math.abs(edge.error))"
              :stroke-width="edgeWidth(edge.weight)"
            />
          </g>

          <g font-family="ui-monospace, monospace" font-size="9.5" text-anchor="middle">
            <text
              v-for="edge in currentStep.edges"
              :key="`lbl-${edge.u}-${edge.v}`"
              :x="edgeMidpoint(edge.u, edge.v).x"
              :y="edgeMidpoint(edge.u, edge.v).y - 5"
              :fill="Math.abs(edge.error) > 0.02 ? '#b8512c' : '#6a6b63'"
              paint-order="stroke"
              stroke="#f7f6f2"
              stroke-width="3"
            >
              {{ labelMode === 'marginals'
                ? `${edge.probability.toFixed(2)}/${edge.target.toFixed(2)}`
                : edge.weight.toFixed(2) }}
            </text>
          </g>

          <g>
            <g v-for="(p, i) in scaled" :key="i">
              <circle :cx="p.x" :cy="p.y" :r="NODE_RADIUS" fill="#f7f6f2" stroke="#292b28" stroke-width="1.5" />
              <text
                :x="p.x"
                :y="p.y + 4"
                text-anchor="middle"
                font-size="11.5"
                font-weight="600"
                fill="#292b28"
              >{{ cityLabel(i) }}</text>
            </g>
          </g>
        </svg>

        <div class="flex flex-col gap-3">
          <p class="text-[10px] font-medium tracking-[0.18em] text-muted-foreground">
            CONVERGENCE OF MAX MARGINAL ERROR
          </p>
          <FittingConvergenceChart
            :gradient-steps="gradientRun.steps"
            :multiplicative-steps="multiplicativeRun.steps"
            :active-method="method"
            :current-iteration="iterIdx"
          />
        </div>
      </div>

      <dl class="stat-grid mt-5 sm:grid-cols-4">
        <div>
          <dt class="stat-label">ITERATION</dt>
          <dd class="stat-value">{{ iterIdx }} / {{ maxIter }}</dd>
        </div>
        <div>
          <dt class="stat-label">MAX ERROR |q - p|</dt>
          <dd class="stat-value text-primary">
            {{ currentStep.maxError < 1e-3 ? currentStep.maxError.toExponential(1) : currentStep.maxError.toFixed(3) }}
          </dd>
        </div>
        <div>
          <dt class="stat-label">DUAL OBJECTIVE <MathExpression expr="g(\gamma)" /></dt>
          <dd class="stat-value">{{ currentStep.dualObjective.toFixed(4) }}</dd>
        </div>
        <div>
          <dt class="stat-label">SHANNON ENTROPY <MathExpression expr="H" /></dt>
          <dd class="stat-value">{{ currentStep.entropy.toFixed(4) }}</dd>
        </div>
      </dl>

      <details class="mt-5 rounded-md border bg-secondary/30 px-4 py-3 text-xs">
        <summary class="cursor-pointer font-medium text-foreground">
          Inspect all {{ currentStep.edges.length }} support edges at iteration {{ iterIdx }}
        </summary>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b text-[10px] tracking-[0.14em] text-muted-foreground">
                <th class="py-1.5 pr-4 font-medium">EDGE</th>
                <th class="py-1.5 pr-4 font-medium">TARGET <MathExpression expr="p_e" /></th>
                <th class="py-1.5 pr-4 font-medium">CURRENT <MathExpression expr="q_e" /></th>
                <th class="py-1.5 pr-4 font-medium">RESIDUAL</th>
                <th class="py-1.5 font-medium">CONDUCTANCE <MathExpression expr="\lambda_e" /></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="edge in currentStep.edges"
                :key="`row-${edge.u}-${edge.v}`"
                class="border-b text-muted-foreground"
              >
                <td class="py-1.5 pr-4 font-mono text-foreground">
                  {{ cityLabel(edge.u) }}-{{ cityLabel(edge.v) }}
                </td>
                <td class="py-1.5 pr-4 font-mono">{{ edge.target.toFixed(4) }}</td>
                <td class="py-1.5 pr-4 font-mono">{{ edge.probability.toFixed(4) }}</td>
                <td
                  class="py-1.5 pr-4 font-mono"
                  :class="Math.abs(edge.error) > 0.01 ? 'text-primary' : ''"
                >
                  {{ edge.error >= 0 ? `+${edge.error.toFixed(4)}` : edge.error.toFixed(4) }}
                </td>
                <td class="py-1.5 font-mono text-foreground">{{ edge.weight.toFixed(3) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
        Both algorithms minimise the same convex dual objective from the chosen starting
        condition. Because the dual is convex with a unique zero-mean minimiser on the
        positive support, different starting seeds and update rules converge numerically
        to the same conductances <MathExpression expr="\lambda^*" /> and Shannon entropy
        <MathExpression expr="H(\mu^*)" /> (to within the stopping tolerance of
        <MathExpression expr="10^{-6}" />). Fixed-step gradient descent is only
        guaranteed to decrease monotonically for sufficiently small learning rates; try
        pushing <MathExpression expr="\eta" /> high to see overshooting.
      </p>
    </template>

    <template v-else>
      <p v-if="solverState === 'solving'" class="mt-5 text-sm text-muted-foreground" role="status">
        Solving the Held-Karp LP to build the target marginals p = (1 - 1/n)z…
      </p>
      <p v-else-if="solverState === 'error'" class="mt-5 text-sm text-destructive" role="alert">
        The solver failed: {{ errorMessage }}
        <Button variant="link" class="h-auto px-1" @click="solveAtspShadow">Try again</Button>
      </p>
    </template>
  </div>
</template>

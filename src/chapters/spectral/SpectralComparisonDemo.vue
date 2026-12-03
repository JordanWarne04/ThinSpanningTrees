<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance, metricClosure } from '@/algorithms/instance'
import { fitMaxEntropyMarginals, scaleShadowToTreePolytope, type TargetEdge } from '@/algorithms/maxEntropy'
import {
  buildCircularLadder,
  compareSpectralAndCombMethods,
  type MethodThinnessSummary,
} from '@/algorithms/spectral'
import { symmetrizedShadow, type WeightedEdge } from '@/algorithms/thinness'
import { RING_EDGES } from '@/chapters/thinness/ringGraph'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'
import { createSolver } from '@/lib/solver'

const CITY_COUNT = 8
const SEED_ATSP = 37
const SAMPLE_SIZES = [50, 150] as const

const raw = generateInstance(CITY_COUNT, SEED_ATSP)
const cost = metricClosure(raw.cost)

// Preset 2: Circular ladder m = 4 (n = 8)
const LADDER4 = buildCircularLadder(4)

// Preset 3: Skewed 2x4 grid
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

// Preset 4: Ring with chords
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

const fittedCache = new Map<string, WeightedEdge[]>()
function getFitted(key: string, targets: TargetEdge[]): WeightedEdge[] {
  const hit = fittedCache.get(key)
  if (hit) return hit
  const fit = fitMaxEntropyMarginals(CITY_COUNT, targets, { method: 'multiplicative', stepSize: 0.6 })
  const out = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
  fittedCache.set(key, out)
  return out
}

type FamilyId = 'atsp-shadow' | 'ladder4' | 'skewed-grid' | 'ring-chords'
type SolverState = 'solving' | 'done' | 'unsupported' | 'error'

const familyId = ref<FamilyId>('ladder4')
const sampleSize = ref<number>(50)
const seed = ref(17)
const solverState = ref<SolverState>('solving')
const errorMessage = ref('')
const atspShadow = ref<WeightedEdge[] | null>(null)
const atspFitted = ref<WeightedEdge[] | null>(null)

const rows = computed<MethodThinnessSummary[] | null>(() => {
  if (familyId.value === 'atsp-shadow') {
    if (!atspShadow.value || !atspFitted.value) return null
    return compareSpectralAndCombMethods(CITY_COUNT, atspFitted.value, atspShadow.value, sampleSize.value, seed.value)
  }
  if (familyId.value === 'ladder4') {
    const fitted = getFitted('ladder4', scaleShadowToTreePolytope(CITY_COUNT, LADDER4.edges))
    return compareSpectralAndCombMethods(CITY_COUNT, fitted, LADDER4.edges, sampleSize.value, seed.value)
  }
  if (familyId.value === 'ring-chords') {
    const fitted = getFitted('ring-chords', RING_TARGETS)
    return compareSpectralAndCombMethods(CITY_COUNT, fitted, RING_REF, sampleSize.value, seed.value)
  }
  const fitted = getFitted('skewed-grid', GRID_TARGETS)
  return compareSpectralAndCombMethods(CITY_COUNT, fitted, GRID_REF, sampleSize.value, seed.value)
})

const chartContainer = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function renderChart(): void {
  if (!chart || !rows.value) return
  const option: EChartsCoreOption = {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 48, right: 16, top: 38, bottom: 44 },
    legend: {
      top: 0,
      right: 0,
      icon: 'rect',
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: '#6a6b63', fontSize: 11 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: '#ffffff',
      borderColor: '#deddd5',
      textStyle: { color: '#292b28', fontSize: 12 },
      valueFormatter: (v: unknown) => Number(v).toFixed(3),
    },
    xAxis: {
      type: 'category',
      data: rows.value.map(r => r.name),
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10, interval: 0 },
    },
    yAxis: {
      type: 'value',
      name: 'mean thinness',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Combinatorial α_comb',
        type: 'bar',
        barMaxWidth: 22,
        data: rows.value.map(r => Number(r.meanComb.toFixed(3))),
        itemStyle: { color: '#43607a', borderRadius: [3, 3, 0, 0] },
      },
      {
        name: 'Spectral α_spec',
        type: 'bar',
        barMaxWidth: 22,
        data: rows.value.map(r => Number(r.meanSpec.toFixed(3))),
        itemStyle: { color: '#b8512c', borderRadius: [3, 3, 0, 0] },
      },
    ],
  }
  chart.setOption(option)
}

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null

async function solveAtsp(): Promise<void> {
  if (typeof Worker === 'undefined') {
    solverState.value = 'unsupported'
    return
  }
  solverState.value = 'solving'
  try {
    solver ??= await createSolver()
    const hk = await solver.solve(buildHeldKarpLp(cost, solver), { msglev: solver.GLP_MSG_OFF })
    if (hk.result.status !== solver.GLP_OPT) {
      throw new Error(`Held-Karp LP finished with status ${hk.result.status}`)
    }
    const shadow = symmetrizedShadow(extractArcs(hk.result.vars))
    const targets = scaleShadowToTreePolytope(CITY_COUNT, shadow)
    const fit = fitMaxEntropyMarginals(CITY_COUNT, targets, { method: 'multiplicative', stepSize: 0.6 })
    atspShadow.value = shadow
    atspFitted.value = fit.finalEdges.map(e => ({ u: e.u, v: e.v, weight: e.weight }))
    solverState.value = 'done'
  }
  catch (error) {
    solverState.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

onMounted(() => {
  if (chartContainer.value && document.createElement('canvas').getContext('2d')) {
    chart = init(chartContainer.value)
    renderChart()
  }
  solveAtsp()
})

watch(rows, renderChart, { deep: true })
useResizeObserver(chartContainer, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
  solver?.terminate()
  solver = null
})
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Experimental comparison of combinatorial and spectral thinness">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 31</span>
      <span>SPECTRAL VERSUS COMBINATORIAL THINNESS ACROSS METHODS</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="familyId === 'ladder4'"
        :class="familyId === 'ladder4' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="familyId = 'ladder4'"
      >
        Circular ladder (n = 8)
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="familyId === 'atsp-shadow'"
        :class="familyId === 'atsp-shadow' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="familyId = 'atsp-shadow'"
      >
        8-city ATSP shadow
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="familyId === 'skewed-grid'"
        :class="familyId === 'skewed-grid' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="familyId = 'skewed-grid'"
      >
        Skewed 2x4 grid
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="familyId === 'ring-chords'"
        :class="familyId === 'ring-chords' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="familyId = 'ring-chords'"
      >
        Ring with chords
      </Button>

      <span class="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

      <span class="text-xs text-muted-foreground">Draws:</span>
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
      <Button variant="outline" size="sm" :disabled="seed <= 1" aria-label="Previous spectral seed" @click="seed -= 1">
        -
      </Button>
      <span class="min-w-6 text-center font-mono text-xs text-foreground">{{ seed }}</span>
      <Button variant="outline" size="sm" aria-label="Next spectral seed" @click="seed += 1">
        +
      </Button>
    </div>

    <div v-show="rows" ref="chartContainer" class="mt-4 h-64 w-full sm:h-72" />

    <div v-if="rows" class="mt-4 overflow-x-auto border-t pt-4">
      <table class="w-full border-collapse text-left text-xs">
        <thead>
          <tr class="border-b text-[10px] tracking-[0.14em] text-muted-foreground">
            <th class="py-2 pr-4 font-medium">METHOD</th>
            <th class="py-2 pr-4 font-medium">MEAN <MathExpression expr="\alpha_{\mathrm{comb}}" /></th>
            <th class="py-2 pr-4 font-medium">MIN <MathExpression expr="\alpha_{\mathrm{comb}}" /></th>
            <th class="py-2 pr-4 font-medium">MEAN <MathExpression expr="\alpha_{\mathrm{spec}}" /></th>
            <th class="py-2 pr-4 font-medium">MIN <MathExpression expr="\alpha_{\mathrm{spec}}" /></th>
            <th class="py-2 font-medium">GAP (SPEC / COMB)</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
            class="border-b text-muted-foreground"
            :class="row.id === 'max-entropy' ? 'font-medium text-foreground' : ''"
          >
            <td class="py-2 pr-4" :class="row.id === 'max-entropy' ? 'text-primary' : 'text-foreground'">
              {{ row.name }}
            </td>
            <td class="py-2 pr-4 font-mono">{{ row.meanComb.toFixed(3) }}</td>
            <td class="py-2 pr-4 font-mono">{{ row.minComb.toFixed(3) }}</td>
            <td class="py-2 pr-4 font-mono text-primary">{{ row.meanSpec.toFixed(3) }}</td>
            <td class="py-2 pr-4 font-mono">{{ row.minSpec.toFixed(3) }}</td>
            <td class="py-2 font-mono">{{ (row.meanSpec / row.meanComb).toFixed(2) }}×</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-else-if="solverState === 'solving'" class="mt-5 text-sm text-muted-foreground" role="status">
      Solving the Held-Karp LP and computing spectral thinness across methods…
    </p>
    <p v-else-if="solverState === 'error'" class="mt-5 text-sm text-destructive" role="alert">
      The solver failed: {{ errorMessage }}
    </p>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Experimental verification on four 8-vertex graph families (exact combinatorial thinness
      over all 127 cuts; numerical generalised eigenvalue for spectral thinness;
      {{ sampleSize }} independent draws per randomised method, seed {{ seed }}). Across
      every method and tested graph family,
      <MathExpression expr="\alpha_{\mathrm{spec}} \ge \alpha_{\mathrm{comb}}" />,
      illustrating the gap between testing all real-valued voltage landscapes and testing
      only binary 0/1 cuts.
    </p>
  </div>
</template>

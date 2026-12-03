<script lang="ts">
import { ladderScalingCurve } from '@/algorithms/spectral'

// Computed once at module load for m = 4..36 (n = 8..72 vertices).
const SCALING_POINTS = ladderScalingCurve([4, 6, 8, 12, 16, 20, 28, 36])
</script>

<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 50, right: 20, top: 44, bottom: 42 },
    legend: {
      top: 0,
      right: 0,
      icon: 'rect',
      itemWidth: 12,
      itemHeight: 2,
      textStyle: { color: '#6a6b63', fontSize: 11 },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#ffffff',
      borderColor: '#deddd5',
      textStyle: { color: '#292b28', fontSize: 12 },
      valueFormatter: (value: unknown) => Number(value).toFixed(3),
    },
    xAxis: {
      type: 'value',
      name: 'vertices n = 2m',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 8,
      max: 72,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      name: 'thinness α',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Spectral α_spec (U-tree)',
        type: 'line',
        data: SCALING_POINTS.map(p => [p.n, Number(p.uTreeSpectral.toFixed(3))]),
        symbolSize: 6,
        lineStyle: { color: '#b8512c', width: 2.4 },
        itemStyle: { color: '#b8512c' },
      },
      {
        name: 'Universal lower bound R_eff (any tree)',
        type: 'line',
        data: SCALING_POINTS.map(p => [p.n, Number(p.rungResistance.toFixed(3))]),
        symbolSize: 5,
        lineStyle: { color: '#292b28', width: 2, type: 'dashed' },
        itemStyle: { color: '#292b28' },
      },
      {
        name: 'Combinatorial bound (U-tree)',
        type: 'line',
        data: SCALING_POINTS.map(p => [p.n, Number(p.combUpperBound.toFixed(3))]),
        symbolSize: 5,
        lineStyle: { color: '#43607a', width: 2 },
        itemStyle: { color: '#43607a' },
      },
    ],
  }
}

onMounted(() => {
  if (!container.value || !document.createElement('canvas').getContext('2d')) return
  chart = init(container.value)
  chart.setOption(buildOption())
})

useResizeObserver(container, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})
</script>

<template>
  <figure class="figure-panel" aria-label="Scaling comparison of spectral and combinatorial thinness on circular ladders">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 30</span>
      <span>SCALING SEPARATION ON CIRCULAR LADDERS</span>
    </div>
    <div
      ref="container"
      class="mt-3 h-64 w-full sm:h-72"
      role="img"
      aria-label="Line chart from n = 8 to n = 72 vertices on the circular ladder.
        The proven combinatorial upper bound for the U-tree decreases toward 1.5 from above,
        while numerical spectral thinness and the exact Fourier rung effective-resistance
        lower bound grow like square root of n."
    />
    <figcaption class="mt-3 text-xs leading-relaxed text-muted-foreground">
      Numerical evaluation from <MathExpression expr="n = 8" /> (<MathExpression expr="m = 4" />)
      to <MathExpression expr="n = 72" /> (<MathExpression expr="m = 36" />). The blue
      curve is the proven combinatorial upper bound
      <MathExpression expr="\frac{1}{1 - 1/m} + \frac{1}{2}" /> for the U-tree, which
      approaches <MathExpression expr="1.5" /> from above as <MathExpression expr="m" />
      grows. The dashed curve is the exact Fourier value of
      <MathExpression expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}})" /> (which lower-bounds
      the spectral thinness of <em>every</em> spanning tree), and the terracotta curve is
      the numerical spectral thinness of the U-tree.
    </figcaption>
  </figure>
</template>

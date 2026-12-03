<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ConvergencePoint } from '@/algorithms/resistance'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

const props = defineProps<{
  points: ConvergencePoint[]
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  const first = props.points[0]
  // Anchor the 1/sqrt(N) reference slope to the first checkpoint's RMSE.
  const scale = first && first.rmse > 0 ? first.rmse * Math.sqrt(first.samples) : 0.4
  const reference = props.points.map(p => [p.samples, scale / Math.sqrt(p.samples)])

  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 54, right: 20, top: 34, bottom: 42 },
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
      valueFormatter: (value: unknown) => Number(value).toFixed(4),
    },
    xAxis: {
      type: 'log',
      name: 'samples N (log)',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'log',
      name: 'error (log)',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Max edge error',
        type: 'line',
        data: props.points.map(p => [p.samples, Math.max(1e-4, p.maxError)]),
        symbolSize: 6,
        lineStyle: { color: '#b8512c', width: 2 },
        itemStyle: { color: '#b8512c' },
      },
      {
        name: 'RMSE',
        type: 'line',
        data: props.points.map(p => [p.samples, Math.max(1e-4, p.rmse)]),
        symbolSize: 6,
        lineStyle: { color: '#292b28', width: 2 },
        itemStyle: { color: '#292b28' },
      },
      {
        name: '1 / sqrt(N) slope',
        type: 'line',
        showSymbol: false,
        data: reference,
        lineStyle: { color: '#9a9b93', type: 'dashed', width: 1.4 },
        itemStyle: { color: '#9a9b93' },
      },
    ],
  }
}

function render(): void {
  if (!chart) {
    return
  }
  chart.setOption(buildOption())
}

onMounted(() => {
  if (!container.value || !document.createElement('canvas').getContext('2d')) {
    return
  }
  chart = init(container.value)
  render()
})

watch(() => props.points, render, { deep: true })
useResizeObserver(container, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div
    ref="container"
    class="h-60 w-full sm:h-64"
    role="img"
    aria-label="Log-log convergence chart plotting Wilson sampling max error and RMSE
      against the number of sampled trees N, compared with the 1 over square root of N slope."
  />
</template>

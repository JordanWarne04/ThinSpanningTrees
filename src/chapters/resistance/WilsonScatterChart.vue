<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

export interface ScatterEdgePoint {
  label: string
  predicted: number
  empirical: number
  count: number
}

const props = defineProps<{
  points: ScatterEdgePoint[]
  samples: number
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 48, right: 20, top: 24, bottom: 42 },
    tooltip: {
      trigger: 'item',
      backgroundColor: '#ffffff',
      borderColor: '#deddd5',
      textStyle: { color: '#292b28', fontSize: 12 },
      formatter: (params: { data?: { label?: string, predicted?: number, empirical?: number, count?: number } }) => {
        const d = params.data
        if (!d?.label) {
          return ''
        }
        return [
          `<strong>Edge ${d.label}</strong>`,
          `Kirchhoff λ R_eff: ${d.predicted!.toFixed(3)}`,
          `Wilson frequency: ${d.empirical!.toFixed(3)} (${d.count}/${props.samples})`,
        ].join('<br/>')
      },
    },
    xAxis: {
      type: 'value',
      name: 'Kirchhoff λ R_eff',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      max: 1.05,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 11 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    yAxis: {
      type: 'value',
      name: 'Wilson frequency',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      max: 1.05,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 11 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'y = x',
        type: 'line',
        silent: true,
        showSymbol: false,
        data: [[0, 0], [1, 1]],
        lineStyle: { color: '#9a9b93', type: 'dashed', width: 1.2 },
      },
      {
        name: 'Edges',
        type: 'scatter',
        symbolSize: 9,
        itemStyle: { color: '#b8512c', opacity: 0.9 },
        data: props.points.map(p => ({
          value: [p.predicted, p.empirical],
          label: p.label,
          predicted: p.predicted,
          empirical: p.empirical,
          count: p.count,
        })),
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

watch(() => [props.points, props.samples], render, { deep: true })
useResizeObserver(container, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div
    ref="container"
    class="h-64 w-full sm:h-72"
    role="img"
    aria-label="Scatter plot comparing Kirchhoff predicted edge probabilities on the
      horizontal axis against empirical Wilson sampling frequencies on the vertical axis,
      clustered along the diagonal y = x."
  />
</template>

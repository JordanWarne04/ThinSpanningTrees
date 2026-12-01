<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

export interface GuaranteePoint {
  name: string
  actualRatio: number
  boundRatio: number
}

const props = defineProps<{
  points: GuaranteePoint[]
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 48, right: 20, top: 40, bottom: 38 },
    legend: {
      top: 0,
      right: 0,
      icon: 'rect',
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: '#6a6b63', fontSize: 12 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: '#ffffff',
      borderColor: '#deddd5',
      textStyle: { color: '#292b28', fontSize: 12 },
      valueFormatter: (value: unknown) => `${Number(value).toFixed(2)}× LP`,
    },
    xAxis: {
      type: 'category',
      data: props.points.map(p => p.name),
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: 'multiple of LP',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLabel: { color: '#6a6b63', formatter: (v: number) => `${v}×` },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Actual tour / LP',
        type: 'bar',
        barMaxWidth: 26,
        data: props.points.map(p => Number(p.actualRatio.toFixed(2))),
        itemStyle: { color: '#b8512c', borderRadius: [3, 3, 0, 0] },
      },
      {
        name: 'Guaranteed upper bound / LP',
        type: 'bar',
        barMaxWidth: 26,
        data: props.points.map(p => Number(p.boundRatio.toFixed(2))),
        itemStyle: { color: '#292b28', borderRadius: [3, 3, 0, 0] },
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
    class="h-64 w-full sm:h-72"
    role="img"
    aria-label="Grouped bar chart comparing each tree's actual tour cost divided by the LP
      optimum against its theoretical (2 alpha + beta) upper bound."
  />
</template>

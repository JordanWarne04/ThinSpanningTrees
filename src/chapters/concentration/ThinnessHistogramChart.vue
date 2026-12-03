<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

export interface ThinnessBin {
  label: string
  maxEntropyPct: number
  uniformPct: number
  randomMstPct: number
}

const props = defineProps<{
  bins: ThinnessBin[]
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 46, right: 16, top: 38, bottom: 42 },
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
      valueFormatter: (value: unknown) => `${Number(value).toFixed(1)}% of draws`,
    },
    xAxis: {
      type: 'category',
      name: 'tree thinness α',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      data: props.bins.map(b => b.label),
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      name: '% of trees',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLabel: { color: '#6a6b63', fontSize: 10, formatter: (v: number) => `${v}%` },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Max-entropy (λ*)',
        type: 'bar',
        barMaxWidth: 16,
        data: props.bins.map(b => Number(b.maxEntropyPct.toFixed(1))),
        itemStyle: { color: '#b8512c', borderRadius: [3, 3, 0, 0] },
      },
      {
        name: 'Uniform (λ = 1)',
        type: 'bar',
        barMaxWidth: 16,
        data: props.bins.map(b => Number(b.uniformPct.toFixed(1))),
        itemStyle: { color: '#292b28', opacity: 0.78, borderRadius: [3, 3, 0, 0] },
      },
      {
        name: 'Random MST',
        type: 'bar',
        barMaxWidth: 16,
        data: props.bins.map(b => Number(b.randomMstPct.toFixed(1))),
        itemStyle: { color: '#9a9b93', opacity: 0.75, borderRadius: [3, 3, 0, 0] },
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

watch(() => props.bins, render, { deep: true })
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
    aria-label="Grouped bar chart comparing empirical spanning-tree thinness distributions
      between maximum-entropy fitted sampling and uniform spanning-tree sampling."
  />
</template>

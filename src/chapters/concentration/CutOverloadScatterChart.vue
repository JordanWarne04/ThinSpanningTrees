<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { CutScatterPoint } from '@/algorithms/concentration'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

const props = defineProps<{
  points: CutScatterPoint[]
  expectedRatio: number
  thinnessValue: number
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 50, right: 20, top: 26, bottom: 42 },
    tooltip: {
      trigger: 'item',
      backgroundColor: '#ffffff',
      borderColor: '#deddd5',
      textStyle: { color: '#292b28', fontSize: 12 },
      formatter: (params: { data?: { label?: string, mass?: number, crossings?: number, ratio?: number } }) => {
        const d = params.data
        if (!d?.label) return ''
        return [
          `<strong>Cut S = ${d.label}</strong>`,
          `Reference weight z(δ(S)): ${d.mass!.toFixed(2)}`,
          `Tree crossings: ${d.crossings}`,
          `Overload ratio: <strong>${d.ratio!.toFixed(3)}</strong>`,
        ].join('<br/>')
      },
    },
    xAxis: {
      type: 'value',
      name: 'cut weight z(δ(S))',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    yAxis: {
      type: 'value',
      name: 'ratio |T ∩ δ(S)| / z(δ(S))',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Cuts',
        type: 'scatter',
        symbolSize: 6.5,
        itemStyle: { color: '#b8512c', opacity: 0.72 },
        data: props.points.map(p => ({
          value: [Number(p.mass.toFixed(3)), Number(p.ratio.toFixed(3))],
          label: p.subsetLabel,
          mass: p.mass,
          crossings: p.crossings,
          ratio: p.ratio,
        })),
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { type: 'dashed', width: 1.2 },
          data: [
            {
              yAxis: Number(props.expectedRatio.toFixed(3)),
              lineStyle: { color: '#6a6b63' },
              label: { formatter: `mean 1 - 1/n = ${props.expectedRatio.toFixed(2)}`, color: '#6a6b63', fontSize: 10, position: 'insideEndTop' },
            },
            {
              yAxis: Number(props.thinnessValue.toFixed(3)),
              lineStyle: { color: '#b8512c' },
              label: { formatter: `thinness α = ${props.thinnessValue.toFixed(2)}`, color: '#b8512c', fontSize: 10, position: 'insideEndTop' },
            },
          ],
        },
      },
    ],
  }
}

function render(): void {
  if (!chart) return
  chart.setOption(buildOption())
}

onMounted(() => {
  if (!container.value || !document.createElement('canvas').getContext('2d')) return
  chart = init(container.value)
  render()
})

watch(() => [props.points, props.expectedRatio, props.thinnessValue], render, { deep: true })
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
    aria-label="Scatter plot of all 127 proper cuts for the thinnest sampled tree: cut
      reference weight on the horizontal axis versus overload ratio on the vertical axis."
  />
</template>

<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { FittingStep } from '@/algorithms/maxEntropy'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'

const props = defineProps<{
  gradientSteps: FittingStep[]
  multiplicativeSteps: FittingStep[]
  activeMethod: 'gradient' | 'multiplicative'
  currentIteration: number
}>()

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function buildOption(): EChartsCoreOption {
  const activeSteps = props.activeMethod === 'gradient'
    ? props.gradientSteps
    : props.multiplicativeSteps
  const current = activeSteps[props.currentIteration]
  const maxX = Math.max(
    1,
    props.gradientSteps.length - 1,
    props.multiplicativeSteps.length - 1,
  )

  return {
    animation: reducedMotion.value !== 'reduce',
    grid: { left: 56, right: 20, top: 34, bottom: 40 },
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
      valueFormatter: (value: unknown) => Number(value).toExponential(2),
    },
    xAxis: {
      type: 'value',
      name: 'iteration',
      nameLocation: 'middle',
      nameGap: 24,
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      min: 0,
      max: maxX,
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: { color: '#6a6b63', fontSize: 10 },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'log',
      name: 'max |q_e - p_e|',
      nameTextStyle: { color: '#6a6b63', fontSize: 11 },
      axisLine: { lineStyle: { color: '#deddd5' } },
      axisLabel: {
        color: '#6a6b63',
        fontSize: 10,
        formatter: (v: number) => `10^${Math.round(Math.log10(v))}`,
      },
      splitLine: { lineStyle: { color: '#eeece5' } },
    },
    series: [
      {
        name: 'Gradient descent',
        type: 'line',
        showSymbol: false,
        data: props.gradientSteps.map(s => [s.iteration, Math.max(1e-8, s.maxError)]),
        lineStyle: {
          color: '#292b28',
          width: props.activeMethod === 'gradient' ? 2.4 : 1.5,
          type: props.activeMethod === 'gradient' ? 'solid' : 'dashed',
        },
        itemStyle: { color: '#292b28' },
      },
      {
        name: 'Multiplicative scaling',
        type: 'line',
        showSymbol: false,
        data: props.multiplicativeSteps.map(s => [s.iteration, Math.max(1e-8, s.maxError)]),
        lineStyle: {
          color: '#b8512c',
          width: props.activeMethod === 'multiplicative' ? 2.4 : 1.5,
          type: props.activeMethod === 'multiplicative' ? 'solid' : 'dashed',
        },
        itemStyle: { color: '#b8512c' },
        markLine: current
          ? {
              silent: true,
              symbol: 'none',
              lineStyle: { color: '#6a6b63', type: 'dashed', width: 1.1 },
              label: { show: false },
              data: [{ xAxis: current.iteration }],
            }
          : undefined,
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

watch(
  () => [props.gradientSteps, props.multiplicativeSteps, props.activeMethod, props.currentIteration],
  render,
  { deep: true },
)
useResizeObserver(container, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div
    ref="container"
    class="h-56 w-full sm:h-60"
    role="img"
    aria-label="Log-scale chart showing the maximum marginal error between Kirchhoff
      inclusion probabilities and target probabilities shrinking toward zero across iterations."
  />
</template>

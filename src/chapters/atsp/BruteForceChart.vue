<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { bruteForceOperations, estimatedSeconds, heldKarpOperations } from '@/algorithms/complexity'
import { init, type ECharts, type EChartsCoreOption } from '@/lib/echarts'
import { AGE_OF_UNIVERSE_SECONDS, SECONDS_PER_YEAR, formatDuration } from '@/lib/format'

const CITIES_MIN = 4
const CITIES_MAX = 34

const container = ref<HTMLDivElement | null>(null)
const reducedMotion = usePreferredReducedMotion()
let chart: ECharts | null = null

function secondsSeries(operations: (n: number) => number): [number, number][] {
  const points: [number, number][] = []
  for (let n = CITIES_MIN; n <= CITIES_MAX; n += 1) {
    points.push([n, estimatedSeconds(operations(n))])
  }
  return points
}

const SUPERSCRIPTS: Record<string, string> = {
  '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
}

function tickLabel(value: number): string {
  const exponent = Math.round(Math.log10(value))
  if (exponent % 3 !== 0) {
    return ''
  }
  if (exponent === 0) {
    return '1 s'
  }
  const digits = String(exponent).split('').map(d => SUPERSCRIPTS[d] ?? d).join('')
  return `10${digits} s`
}

interface AxisPoint {
  marker: string
  seriesName: string
  value: [number, number]
}

function tooltipText(params: AxisPoint | AxisPoint[]): string {
  const points = Array.isArray(params) ? params : [params]
  const first = points[0]
  if (!first) {
    return ''
  }
  const rows = points.map(point =>
    `${point.marker} ${point.seriesName}: <strong>${formatDuration(point.value[1])}</strong>`,
  )
  return [`${first.value[0]} cities`, ...rows].join('<br/>')
}

const option: EChartsCoreOption = {
  animation: false,
  grid: { left: 64, right: 24, top: 44, bottom: 42 },
  legend: {
    top: 0,
    right: 0,
    icon: 'rect',
    itemWidth: 14,
    itemHeight: 2,
    textStyle: { color: '#6a6b63', fontSize: 12 },
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#ffffff',
    borderColor: '#deddd5',
    textStyle: { color: '#292b28', fontSize: 12 },
    formatter: tooltipText,
  },
  xAxis: {
    type: 'value',
    name: 'cities',
    nameLocation: 'middle',
    nameGap: 28,
    nameTextStyle: { color: '#6a6b63' },
    min: CITIES_MIN,
    max: CITIES_MAX,
    minInterval: 1,
    axisLine: { lineStyle: { color: '#deddd5' } },
    axisLabel: { color: '#6a6b63' },
    splitLine: { show: false },
  },
  yAxis: {
    type: 'log',
    axisLabel: { color: '#6a6b63', formatter: tickLabel },
    splitLine: { lineStyle: { color: '#eeece5' } },
  },
  series: [
    {
      name: 'Brute force · (n−1)! tours',
      type: 'line',
      data: secondsSeries(bruteForceOperations),
      showSymbol: false,
      lineStyle: { width: 2.5, color: '#b8512c' },
      itemStyle: { color: '#b8512c' },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: '#9a9b93', type: 'dashed', width: 1 },
        label: { color: '#6a6b63', fontSize: 10, position: 'insideStartTop' },
        data: [
          { yAxis: 1, label: { formatter: 'one second' } },
          { yAxis: SECONDS_PER_YEAR, label: { formatter: 'one year' } },
          { yAxis: AGE_OF_UNIVERSE_SECONDS, label: { formatter: 'age of the universe' } },
        ],
      },
    },
    {
      name: 'Held–Karp · n²2ⁿ steps',
      type: 'line',
      data: secondsSeries(heldKarpOperations),
      showSymbol: false,
      lineStyle: { width: 2, color: '#292b28' },
      itemStyle: { color: '#292b28' },
    },
  ],
}

onMounted(() => {
  // jsdom has no canvas 2D context; skip rendering there.
  if (!container.value || !document.createElement('canvas').getContext('2d')) {
    return
  }
  chart = init(container.value)
  chart.setOption({ ...option, animation: reducedMotion.value !== 'reduce' })
})

useResizeObserver(container, () => chart?.resize())

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div
    ref="container"
    class="h-80 w-full sm:h-96"
    role="img"
    aria-label="Log-scale chart of estimated solve time against number of cities.
      Brute force crosses one year at about 20 cities and exceeds the age of the
      universe near 27, while Held–Karp stays under an hour across the whole range."
  />
</template>

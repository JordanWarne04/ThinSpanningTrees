<script setup lang="ts">
import { Crosshair } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import {
  buildCircularLadder,
  evaluateVoltageEnergy,
  fourierRungResistance,
  spectralThinness,
} from '@/algorithms/spectral'
import { thinness } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

/**
 * Interactive inspector for the circular ladder C_m x K_2 with Held-Karp weights:
 * lets readers manually adjust individual vertex voltages, apply binary 0/1 cut
 * presets or smooth voltage landscapes, or snap directly to the exact maximising
 * eigenvector ("Find worst voltage"), displaying live dissipated energies and their ratio.
 */
const WIDTH = 380
const HEIGHT = 340

const lengthSlider = ref([6])
const treeChoice = ref<'u-tree' | 'comb'>('u-tree')
const selectedVertex = ref(0)
const voltages = ref<number[]>([])
const activePreset = ref<'outer-cut' | 'half-cut' | 'ramp' | 'worst' | 'custom'>('worst')

const m = computed(() => lengthSlider.value[0] ?? 6)
const ladder = computed(() => buildCircularLadder(m.value))
const activeTree = computed(() =>
  treeChoice.value === 'u-tree' ? ladder.value.uTree : ladder.value.combTree)

const spectral = computed(() =>
  spectralThinness(ladder.value.n, activeTree.value, ladder.value.edges))

const exactFourierRung = computed(() => fourierRungResistance(m.value))

function applyPreset(preset: 'outer-cut' | 'half-cut' | 'ramp' | 'worst'): void {
  activePreset.value = preset
  const n = ladder.value.n
  const half = m.value
  if (preset === 'worst') {
    voltages.value = [...spectral.value.worstVoltage]
  }
  else if (preset === 'outer-cut') {
    // 0/1 cut separating outer ring (0..m-1) from inner ring (m..2m-1).
    voltages.value = Array.from({ length: n }, (_, i) => (i < half ? 1 : 0))
  }
  else if (preset === 'half-cut') {
    // 0/1 cut splitting the ladder into two contiguous halves.
    const cutLen = Math.floor(half / 2)
    voltages.value = Array.from({ length: n }, (_, i) => (i % half < cutLen ? 1 : 0))
  }
  else {
    // Smooth linear ramp around the rings.
    voltages.value = Array.from({ length: n }, (_, i) => {
      const pos = i % half
      const dist = Math.min(pos, half - pos) / (half / 2)
      return Number((1 - 2 * dist).toFixed(2))
    })
  }
}

watch([m, treeChoice], () => {
  if (selectedVertex.value >= ladder.value.n) {
    selectedVertex.value = 0
  }
  applyPreset(activePreset.value === 'custom' ? 'worst' : activePreset.value)
}, { immediate: true })

const currentEnergy = computed(() =>
  evaluateVoltageEnergy(activeTree.value, ladder.value.edges, voltages.value))

const exactComb = computed(() =>
  ladder.value.n <= 12 ? thinness(activeTree.value, ladder.value.edges, ladder.value.n) : null)

const combDisplay = computed(() => {
  if (exactComb.value !== null) {
    return `${exactComb.value.toFixed(2)} (exact)`
  }
  return treeChoice.value === 'u-tree'
    ? `≤ ${ladder.value.uTreeCombUpperBound.toFixed(2)} (proven)`
    : `≥ ${(m.value / 2).toFixed(1)}`
})

const selectedVoltageSlider = computed({
  get: () => [Number((voltages.value[selectedVertex.value] ?? 0).toFixed(2))],
  set: (val: number[]) => {
    const next = val[0]
    if (next !== undefined) {
      activePreset.value = 'custom'
      voltages.value = voltages.value.map((v, i) => (i === selectedVertex.value ? next : v))
    }
  },
})

const scaled = computed(() => ladder.value.points.map(p => ({
  x: 20 + p.x * (WIDTH - 40),
  y: 16 + p.y * (HEIGHT - 32),
})))

const treeKeys = computed(() => new Set(
  activeTree.value.map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`)),
))

function isInTree(u: number, v: number): boolean {
  return treeKeys.value.has(u < v ? `${u}-${v}` : `${v}-${u}`)
}

function vertexName(index: number): string {
  return index < m.value ? `out ${index}` : `in ${index - m.value}`
}

/** Map voltage x_v in [-1, 1] to slate-blue (-) / cream (0) / terracotta (+). */
function voltageColor(v: number): string {
  const clamped = Math.max(-1, Math.min(1, v))
  if (clamped >= 0) {
    const r = Math.round(247 + (184 - 247) * clamped)
    const g = Math.round(246 + (81 - 246) * clamped)
    const b = Math.round(242 + (44 - 242) * clamped)
    return `rgb(${r}, ${g}, ${b})`
  }
  const t = -clamped
  const r = Math.round(247 + (67 - 247) * t)
  const g = Math.round(246 + (96 - 246) * t)
  const b = Math.round(242 + (122 - 242) * t)
  return `rgb(${r}, ${g}, ${b})`
}
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Interactive circular ladder spectral thinness inspector">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 28</span>
      <span>TESTING VOLTAGES ON THE CIRCULAR LADDER</span>
    </div>

    <div class="mt-4 grid gap-4 rounded-md border bg-secondary/40 px-4 py-3 sm:grid-cols-2">
      <div>
        <div class="flex items-baseline justify-between text-xs">
          <span class="text-foreground">
            Ladder length <strong class="font-mono text-primary">m = {{ m }}</strong>
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            n = {{ ladder.n }}, z_rung = 2/{{ m }} = {{ (2 / m).toFixed(2) }}
          </span>
        </div>
        <Slider
          v-model="lengthSlider"
          class="mt-3 mb-1"
          :min="4"
          :max="20"
          :step="2"
          aria-label="Circular ladder length m"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2 sm:justify-end">
        <span class="text-xs text-muted-foreground">Tree:</span>
        <Button
          variant="outline"
          size="sm"
          :aria-pressed="treeChoice === 'u-tree'"
          :class="treeChoice === 'u-tree' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
          @click="treeChoice = 'u-tree'"
        >
          U-tree (1 rung)
        </Button>
        <Button
          variant="outline"
          size="sm"
          :aria-pressed="treeChoice === 'comb'"
          :class="treeChoice === 'comb' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
          @click="treeChoice = 'comb'"
        >
          Comb (all rungs)
        </Button>
      </div>
    </div>

    <!-- Voltage presets + Find worst voltage -->
    <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Voltage landscape presets">
      <span class="text-xs text-muted-foreground">Voltage x:</span>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="activePreset === 'outer-cut'"
        :class="activePreset === 'outer-cut' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="applyPreset('outer-cut')"
      >
        0/1 cut (outer vs inner)
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="activePreset === 'half-cut'"
        :class="activePreset === 'half-cut' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="applyPreset('half-cut')"
      >
        0/1 cut (half ladder)
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="activePreset === 'ramp'"
        :class="activePreset === 'ramp' ? 'border-foreground/40 bg-secondary text-foreground' : ''"
        @click="applyPreset('ramp')"
      >
        Linear ramp
      </Button>
      <Button
        variant="outline"
        size="sm"
        :aria-pressed="activePreset === 'worst'"
        :class="activePreset === 'worst' ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="applyPreset('worst')"
      >
        <Crosshair class="size-3.5" aria-hidden="true" />
        Find worst voltage
      </Button>
    </div>

    <div class="mt-4 grid items-center gap-6 lg:grid-cols-[1.1fr_1fr]">
      <svg
        class="mx-auto block w-full max-w-95"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        :aria-label="`Circular ladder with ${ladder.n} vertices showing the ${treeChoice} spanning tree
          and clickable vertices shaded by the current voltage vector x.`"
      >
        <g stroke-linecap="round">
          <line
            v-for="edge in ladder.edges"
            :key="`ld-${edge.u}-${edge.v}`"
            :x1="scaled[edge.u]!.x"
            :y1="scaled[edge.u]!.y"
            :x2="scaled[edge.v]!.x"
            :y2="scaled[edge.v]!.y"
            :stroke="isInTree(edge.u, edge.v)
              ? (edge.v - edge.u === m ? '#b8512c' : '#292b28')
              : '#dcdad0'"
            :stroke-width="isInTree(edge.u, edge.v) ? (edge.v - edge.u === m ? 3.2 : 2.2) : 1.1"
            :stroke-dasharray="!isInTree(edge.u, edge.v) && edge.v - edge.u === m ? '3 3' : undefined"
          />
        </g>

        <g
          v-for="(p, i) in scaled"
          :key="i"
          class="cursor-pointer"
          role="button"
          tabindex="0"
          :aria-pressed="selectedVertex === i"
          :aria-label="`Select vertex ${vertexName(i)}, voltage ${(voltages[i] ?? 0).toFixed(2)}`"
          @click="selectedVertex = i"
          @keydown.enter.prevent="selectedVertex = i"
          @keydown.space.prevent="selectedVertex = i"
        >
          <circle
            v-if="selectedVertex === i"
            :cx="p.x"
            :cy="p.y"
            :r="(m > 14 ? 6.5 : 8.5) + 4"
            fill="none"
            stroke="#b8512c"
            stroke-width="1.8"
          />
          <circle
            :cx="p.x"
            :cy="p.y"
            :r="m > 14 ? 6.5 : 8.5"
            :fill="voltageColor(voltages[i] ?? 0)"
            stroke="#292b28"
            stroke-width="1.3"
          />
        </g>
      </svg>

      <div class="flex flex-col gap-3">
        <!-- Manual vertex voltage tuner -->
        <div class="rounded-md border bg-secondary/40 px-3.5 py-2.5">
          <div class="flex items-baseline justify-between text-xs">
            <span class="font-medium text-foreground">
              Click any vertex to tune:
              <strong class="font-mono text-primary">{{ vertexName(selectedVertex) }}</strong>
            </span>
            <span class="font-mono text-xs text-foreground">
              x = {{ (voltages[selectedVertex] ?? 0).toFixed(2) }}
            </span>
          </div>
          <Slider
            v-model="selectedVoltageSlider"
            class="mt-2.5 mb-0.5"
            :min="-1"
            :max="1"
            :step="0.05"
            aria-label="Selected vertex voltage x_v"
          />
        </div>

        <!-- Live energy readout for current x -->
        <dl class="grid grid-cols-3 gap-2 text-xs">
          <div class="rounded-md border bg-secondary/40 px-2.5 py-2">
            <dt class="text-[10px] tracking-[0.12em] text-muted-foreground">TREE POWER</dt>
            <dd class="mt-0.5 font-mono text-sm text-foreground">
              {{ currentEnergy.treeEnergy.toFixed(2) }}
            </dd>
          </div>
          <div class="rounded-md border bg-secondary/40 px-2.5 py-2">
            <dt class="text-[10px] tracking-[0.12em] text-muted-foreground">REF. POWER</dt>
            <dd class="mt-0.5 font-mono text-sm text-foreground">
              {{ currentEnergy.referenceEnergy.toFixed(2) }}
            </dd>
          </div>
          <div class="rounded-md border bg-secondary/40 px-2.5 py-2">
            <dt class="text-[10px] tracking-[0.12em] text-muted-foreground">ENERGY RATIO</dt>
            <dd class="mt-0.5 font-mono text-sm font-medium text-primary">
              {{ currentEnergy.ratio.toFixed(2) }}
            </dd>
          </div>
        </dl>

        <!-- Global bounds -->
        <dl class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-md border bg-secondary/40 px-3 py-2">
            <dt class="text-[10px] tracking-[0.12em] text-muted-foreground">
              COMBINATORIAL <MathExpression expr="\alpha_{\mathrm{comb}}" />
            </dt>
            <dd class="mt-0.5 font-mono text-sm text-foreground">{{ combDisplay }}</dd>
          </div>
          <div class="rounded-md border bg-secondary/40 px-3 py-2">
            <dt class="text-[10px] tracking-[0.12em] text-muted-foreground">
              SPECTRAL <MathExpression expr="\alpha_{\mathrm{spec}}" /> (NUM.)
            </dt>
            <dd class="mt-0.5 font-mono text-sm font-medium text-primary">
              {{ spectral.spectralThinness.toFixed(2) }}
              <span class="block text-[10px] font-normal text-muted-foreground">
                rung <MathExpression expr="R_{\mathrm{eff}} =" /> {{ exactFourierRung.toFixed(2) }}
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Compare <strong>0/1 cut (outer vs inner)</strong> (which gives ratio 0.50 on the U-tree:
      1 tree crossing divided by total rung conductance
      <MathExpression expr="m \cdot (2/m) = 2" />) against
      <strong>Find worst voltage</strong> (a smooth dipole peaking across the single tree rung
      and fading along both rails). Click any vertex to adjust its voltage manually and watch
      the live power ratio respond.
    </p>
  </div>
</template>

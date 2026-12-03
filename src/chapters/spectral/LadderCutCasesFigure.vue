<script setup lang="ts">
/**
 * Compact three-panel schematic illustrating the three cut cases proving
 * z(delta(S)) >= 2 on the circular ladder C_m x K_2 (m = 6 shown).
 */
const M = 6
const CX = 86
const CY = 76
const R_OUT = 54
const R_IN = 28

const outer = Array.from({ length: M }, (_, i) => {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / M
  return { x: CX + R_OUT * Math.cos(a), y: CY + R_OUT * Math.sin(a) }
})
const inner = Array.from({ length: M }, (_, i) => {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / M
  return { x: CX + R_IN * Math.cos(a), y: CY + R_IN * Math.sin(a) }
})
const pts = [...outer, ...inner]

const edges: { u: number, v: number, isRung: boolean }[] = []
for (let i = 0; i < M; i += 1) {
  edges.push({ u: i, v: (i + 1) % M, isRung: false })
  edges.push({ u: M + i, v: M + ((i + 1) % M), isRung: false })
  edges.push({ u: i, v: M + i, isRung: true })
}

const CASES = [
  {
    title: 'Case 1: Neither ring split',
    // S = entire inner ring (6..11)
    inS: Array.from({ length: 12 }, (_, i) => i >= M),
    formula: 'm rungs × (2/m) = 2',
  },
  {
    title: 'Case 2: One ring split',
    // S = two vertices on outer ring (0, 1)
    inS: Array.from({ length: 12 }, (_, i) => i === 0 || i === 1),
    formula: '≥ 2 rails + ≥ 1 rung ≥ 2',
  },
  {
    title: 'Case 3: Both rings split',
    // S = left half of both rings (0, 1, 2, 6, 7, 8)
    inS: Array.from({ length: 12 }, (_, i) => (i % M) < 3),
    formula: '≥ 4 rails = 4(1 - 1/m) ≥ 2',
  },
] as const
</script>

<template>
  <div
    class="my-4 grid gap-4 sm:grid-cols-3"
    role="img"
    aria-label="Three cut cases on the circular ladder proving Held-Karp feasibility:
      neither ring split crosses all m rungs (weight 2), one ring split crosses at least
      two rails and one rung (weight at least 2), and both rings split crosses at least
      four rails (weight at least 2)."
  >
    <div
      v-for="item in CASES"
      :key="item.title"
      class="flex flex-col items-center gap-1.5 rounded-md border bg-secondary/35 p-3"
    >
      <p class="text-[11px] font-medium text-foreground">{{ item.title }}</p>
      <svg viewBox="0 0 172 152" class="block w-full max-w-42" aria-hidden="true">
        <line
          v-for="(e, idx) in edges"
          :key="idx"
          :x1="pts[e.u]!.x" :y1="pts[e.u]!.y"
          :x2="pts[e.v]!.x" :y2="pts[e.v]!.y"
          :stroke="item.inS[e.u] !== item.inS[e.v] ? '#b8512c' : '#d2d0c5'"
          :stroke-width="item.inS[e.u] !== item.inS[e.v] ? 2.4 : 1.1"
          :stroke-dasharray="e.isRung && item.inS[e.u] === item.inS[e.v] ? '2 2' : undefined"
        />
        <circle
          v-for="(p, i) in pts"
          :key="i"
          :cx="p.x" :cy="p.y" r="4.5"
          :fill="item.inS[i] ? '#b8512c' : '#f7f6f2'"
          :stroke="item.inS[i] ? '#b8512c' : '#292b28'"
          stroke-width="1.2"
        />
      </svg>
      <p class="font-mono text-[10px] text-primary">{{ item.formula }}</p>
    </div>
  </div>
</template>

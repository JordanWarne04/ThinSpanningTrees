<script setup lang="ts">
/**
 * Fixed 3-panel illustration comparing 1, 2, and 3 parallel unit resistors
 * between terminals u and v under 1 unit of injected current.
 */
const PANELS = [
  {
    count: 1,
    title: '1 path (a bridge)',
    resistance: '1',
    currentPerPath: '1',
    curves: [0],
    caption: 'All current is forced through the single wire. Effective resistance is 1; every spanning tree must include it.',
  },
  {
    count: 2,
    title: '2 parallel paths',
    resistance: '1/2',
    currentPerPath: '1/2',
    curves: [-34, 34],
    caption: 'Current splits evenly across both paths, halving the voltage drop to 1/2. Each edge is only half as indispensable.',
  },
  {
    count: 3,
    title: '3 parallel paths',
    resistance: '1/3',
    currentPerPath: '1/3',
    curves: [-46, 0, 46],
    caption: 'Three routes share the load equally, dropping effective resistance to 1/3. More backup paths mean higher redundancy.',
  },
] as const

const U = { x: 42, y: 80 }
const V = { x: 198, y: 80 }

function wirePath(offset: number): string {
  const midX = (U.x + V.x) / 2
  const midY = U.y + offset
  return `M ${U.x + 8} ${U.y} Q ${midX} ${midY} ${V.x - 8} ${V.y}`
}

function labelPos(offset: number): { x: number, y: number } {
  return {
    x: (U.x + V.x) / 2,
    y: U.y + offset * 0.5 - 6,
  }
}
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 14</span>
      <span>PARALLEL PATHS AND REDUNDANCY</span>
    </div>
    <div
      class="mt-3 grid gap-6 sm:grid-cols-3"
      role="img"
      aria-label="Three panels comparing one, two, and three parallel unit resistors between
        terminals u and v with one unit of injected current. Effective resistance drops from
        1 to 1/2 to 1/3 as alternative paths share the current."
    >
      <div v-for="panel in PANELS" :key="panel.count" class="flex flex-col gap-2">
        <svg viewBox="0 0 240 156" class="block w-full" aria-hidden="true">
          <defs>
            <marker
              :id="`par-arrow-${panel.count}`" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5" markerHeight="5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
            </marker>
          </defs>

          <!-- Current injection arrows -->
          <text x="16" y="64" font-family="ui-monospace, monospace" font-size="9.5" fill="#b8512c">+1</text>
          <text x="210" y="64" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">-1</text>

          <!-- Parallel wires -->
          <g fill="none">
            <path
              v-for="(offset, i) in panel.curves"
              :key="i"
              :d="wirePath(offset)"
              stroke="#b8512c"
              :stroke-width="1.3 + 2.1 / panel.count"
              :marker-end="`url(#par-arrow-${panel.count})`"
            />
          </g>

          <!-- Current labels on each wire -->
          <g font-family="ui-monospace, monospace" font-size="9.5" fill="#b8512c" text-anchor="middle">
            <text
              v-for="(offset, i) in panel.curves"
              :key="`lbl-${i}`"
              :x="labelPos(offset).x"
              :y="labelPos(offset).y"
              paint-order="stroke"
              stroke="#f7f6f2"
              stroke-width="3"
            >{{ panel.currentPerPath }}</text>
          </g>

          <!-- Terminals u and v -->
          <circle :cx="U.x" :cy="U.y" r="8" fill="#fdf3ee" stroke="#b8512c" stroke-width="1.8" />
          <text :x="U.x" :y="U.y + 3.5" text-anchor="middle" font-size="10.5" font-style="italic" fill="#292b28">u</text>

          <circle :cx="V.x" :cy="V.y" r="8" fill="#f7f6f2" stroke="#292b28" stroke-width="1.8" />
          <text :x="V.x" :y="V.y + 3.5" text-anchor="middle" font-size="10.5" font-style="italic" fill="#292b28">v</text>

          <!-- Effective resistance summary -->
          <text x="120" y="144" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="#292b28">
            R_eff = {{ panel.resistance }}
          </text>
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <span class="font-medium text-foreground">{{ panel.title }}:</span>
          {{ panel.caption }}
        </p>
      </div>
    </div>
  </figure>
</template>

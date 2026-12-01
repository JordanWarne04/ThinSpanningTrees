<script setup lang="ts">
/**
 * Fixed illustration of the OPT/2 matching argument, not a computed result.
 * Ten cities on a stylised optimal tour; six of them have odd degree in the
 * spanning tree and get connected by a shortcut cycle, which splits into two
 * interleaved perfect matchings.
 */
const CENTER = { x: 120, y: 102 }

const ANGLES = [262, 300, 338, 10, 40, 75, 110, 140, 175, 215]
const RADII = [78, 86, 80, 83, 76, 85, 79, 82, 77, 84]

const points = ANGLES.map((angle, i) => ({
  x: CENTER.x + RADII[i]! * Math.cos((angle * Math.PI) / 180),
  y: CENTER.y + RADII[i]! * Math.sin((angle * Math.PI) / 180),
}))

/** Odd-degree vertices, in the order the tour visits them. */
const ODD = [1, 2, 4, 6, 7, 9]

const tourPath = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')} Z`
const oddCyclePath = `M ${ODD.map(i => `${points[i]!.x} ${points[i]!.y}`).join(' L ')} Z`

/** Edges of the odd cycle, alternately assigned to the two matchings. */
const cycleEdges = ODD.map((from, i) => ({
  from: points[from]!,
  to: points[ODD[(i + 1) % ODD.length]!]!,
  matching: i % 2 === 0 ? 1 : 2,
}))

function oddLabel(position: number): string {
  return `o${position + 1}`
}
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 05</span>
      <span>WHY THE HALF</span>
    </div>
    <div
      class="mt-3 grid gap-6 sm:grid-cols-3"
      role="img"
      aria-label="Three panels. First, the optimal tour through ten cities with the six
        odd-degree vertices ringed. Second, a shortcut cycle connecting only those six
        vertices in tour order, costing at most the tour. Third, that cycle's edges
        coloured alternately, splitting it into two perfect matchings; the cheaper one
        costs at most half the tour."
    >
      <div v-for="panel in [1, 2, 3]" :key="panel" class="flex flex-col gap-2">
        <svg viewBox="0 0 240 204" class="block w-full" aria-hidden="true">
          <!-- Optimal tour: full in panel 1, faded backdrop in panel 2, absent in 3. -->
          <path
            v-if="panel <= 2"
            :d="tourPath"
            fill="none"
            :stroke="panel === 1 ? '#292b28' : '#deddd5'"
            :stroke-width="panel === 1 ? 2 : 1.5"
            stroke-linejoin="round"
          />

          <!-- Shortcut cycle through the odd vertices. -->
          <path
            v-if="panel === 2"
            :d="oddCyclePath"
            fill="none"
            stroke="#b8512c"
            stroke-width="2"
            stroke-linejoin="round"
          />

          <!-- The same cycle, split into its two interleaved matchings. -->
          <g v-if="panel === 3" fill="none" stroke-linecap="round">
            <line
              v-for="(edge, i) in cycleEdges"
              :key="i"
              :x1="edge.from.x"
              :y1="edge.from.y"
              :x2="edge.to.x"
              :y2="edge.to.y"
              :stroke="edge.matching === 1 ? '#b8512c' : '#292b28'"
              :stroke-width="2.2"
              :stroke-dasharray="edge.matching === 2 ? '6 5' : undefined"
            />
          </g>

          <!-- Cities. -->
          <g v-for="(p, i) in points" :key="i">
            <template v-if="ODD.includes(i)">
              <circle :cx="p.x" :cy="p.y" r="6" fill="#f7f6f2" stroke="#b8512c" stroke-width="2" />
              <text
                :x="p.x + (p.x >= 120 ? 10 : -10)"
                :y="p.y + 4"
                :text-anchor="p.x >= 120 ? 'start' : 'end'"
                font-size="10"
                font-style="italic"
                fill="#6a6b63"
              >{{ oddLabel(ODD.indexOf(i)) }}</text>
            </template>
            <circle v-else :cx="p.x" :cy="p.y" r="4" fill="#deddd5" />
          </g>
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <template v-if="panel === 1">
            The optimal tour. Ringed cities are the ones the spanning tree
            leaves with odd degree, named in visiting order.
          </template>
          <template v-else-if="panel === 2">
            Connect the odd vertices in that order. By the triangle inequality,
            every edge costs at most the stretch of tour it shortcuts, so this
            cycle costs at most <span class="text-foreground">OPT</span>.
          </template>
          <template v-else>
            Alternate edges form two perfect matchings:
            <span class="text-primary">solid</span> and
            <span class="text-foreground">dashed</span>. They share the cycle's
            cost, so the cheaper one costs at most
            <span class="text-foreground">OPT/2</span>.
          </template>
        </p>
      </div>
    </div>
  </figure>
</template>

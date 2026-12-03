<script setup lang="ts">
/**
 * Exact comparison of two distributions over the 8 spanning trees of a 4-vertex
 * diamond (A-B-C-D with diagonal B-D). Both achieve the exact same edge inclusion
 * probabilities (0.625 on every outer edge, 0.500 on B-D) and the same expected
 * crossings (1.75) across the cut S = {A, B}, yet very different probabilities of
 * hitting the worst-case 3-edge crossing. All statistics are computed directly.
 */
// Edges indexed 0..4: AB, BC, CD, DA, BD. Cut S = {A, B} crosses edges BC(1), DA(3), BD(4).
const CUT_EDGE_INDICES = [1, 3, 4] as const

const DIAMOND_TREES: [number, number, number][] = [
  [0, 1, 2], // AB, BC, CD -> 1 crossing
  [1, 2, 3], // BC, CD, DA -> 2 crossings
  [2, 3, 0], // CD, DA, AB -> 1 crossing
  [3, 0, 1], // DA, AB, BC -> 2 crossings
  [4, 0, 2], // BD, AB, CD -> 1 crossing
  [4, 1, 3], // BD, BC, DA -> 3 crossings!
  [4, 0, 1], // BD, AB, BC -> 2 crossings
  [4, 2, 3], // BD, CD, DA -> 2 crossings
]

const CONCENTRATED = [1 / 8, 1 / 8, 1 / 8, 1 / 8, 1 / 4, 1 / 4, 0, 0]
const MAX_ENTROPY = [1 / 8, 1 / 8, 1 / 8, 1 / 8, 1 / 8, 1 / 8, 1 / 8, 1 / 8]

function summarize(probs: number[]) {
  const entropy = probs.reduce((s, p) => (p > 0 ? s - p * Math.log(p) : s), 0)
  const crossingsProb = new Map<number, number>([[1, 0], [2, 0], [3, 0]])
  let expectedCrossings = 0
  for (let t = 0; t < DIAMOND_TREES.length; t += 1) {
    const count = DIAMOND_TREES[t]!.filter(e => (CUT_EDGE_INDICES as readonly number[]).includes(e)).length
    const p = probs[t]!
    crossingsProb.set(count, (crossingsProb.get(count) ?? 0) + p)
    expectedCrossings += count * p
  }
  const variance = [1, 2, 3].reduce((s, k) =>
    s + (crossingsProb.get(k) ?? 0) * (k - expectedCrossings) ** 2, 0)
  return {
    entropy,
    expectedCrossings,
    variance,
    crossingBars: [1, 2, 3].map(k => ({ crossings: k, prob: crossingsProb.get(k) ?? 0 })),
  }
}

const PANELS = [
  {
    title: 'Concentrated (6 of 8 trees)',
    probs: CONCENTRATED,
    stats: summarize(CONCENTRATED),
    accent: false,
    caption: 'Same edge probabilities (0.625 outer, 0.500 diagonal) and same average crossings (1.75), yet 25% of draws overload the cut {A, B} with all 3 crossing edges.',
  },
  {
    title: 'Spread evenly (all 8 trees)',
    probs: MAX_ENTROPY,
    stats: summarize(MAX_ENTROPY),
    accent: true,
    caption: 'Identical edge probabilities and average crossings (1.75), but the worst-case 3-edge crossing drops by half to 12.5%, with noticeably lower variance.',
  },
] as const
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 19</span>
      <span>SAME EDGE MARGINALS, DIFFERENT CUT CROSSINGS</span>
    </div>
    <div
      class="mt-3 grid gap-6 sm:grid-cols-2"
      role="img"
      aria-label="Comparison of two distributions over the 8 spanning trees of a 4-vertex
        diamond that share identical edge probabilities. The concentrated distribution hits
        the worst-case 3-edge cut crossing 25 percent of the time, while the evenly spread
        distribution cuts that tail probability in half to 12.5 percent."
    >
      <div v-for="panel in PANELS" :key="panel.title" class="flex flex-col gap-2">
        <div class="rounded-md border bg-secondary/40 p-4">
          <div class="flex items-baseline justify-between gap-2 text-xs">
            <span class="font-medium text-foreground">{{ panel.title }}</span>
            <span
              class="font-mono text-[11px]"
              :class="panel.accent ? 'text-primary' : 'text-muted-foreground'"
            >
              Var = {{ panel.stats.variance.toFixed(2) }}
            </span>
          </div>

          <!-- Tree probabilities -->
          <p class="mt-2 text-[10px] tracking-[0.14em] text-muted-foreground">
            PROBABILITY PER SPANNING TREE
          </p>
          <svg viewBox="0 0 240 62" class="mt-1 block w-full" aria-hidden="true">
            <line x1="8" y1="46" x2="232" y2="46" stroke="#deddd5" stroke-width="1" />
            <g v-for="(p, i) in panel.probs" :key="i">
              <rect
                :x="14 + i * 27"
                :y="46 - p * 150"
                width="18"
                :height="Math.max(1.5, p * 150)"
                rx="2"
                :fill="p === 0 ? '#deddd5' : panel.accent ? '#b8512c' : '#292b28'"
              />
              <text
                :x="23 + i * 27"
                y="58"
                text-anchor="middle"
                font-family="ui-monospace, monospace"
                font-size="8"
                fill="#6a6b63"
              >T{{ i + 1 }}</text>
            </g>
          </svg>

          <!-- Resulting cut-crossing distribution on S = {A, B} -->
          <p class="mt-3 text-[10px] tracking-[0.14em] text-muted-foreground">
            CROSSINGS ACROSS CUT S = {A, B} (MEAN {{ panel.stats.expectedCrossings.toFixed(2) }})
          </p>
          <div class="mt-1.5 flex flex-col gap-1.5 text-[11px]">
            <div v-for="bar in panel.stats.crossingBars" :key="bar.crossings" class="flex items-center gap-2">
              <span class="w-12 font-mono text-muted-foreground">{{ bar.crossings }} edge{{ bar.crossings === 1 ? '' : 's' }}</span>
              <div class="h-2.5 flex-1 rounded-xs bg-background">
                <div
                  class="h-full rounded-xs"
                  :class="bar.crossings === 3 ? 'bg-primary' : 'bg-foreground/75'"
                  :style="{ width: `${(bar.prob * 100).toFixed(1)}%` }"
                />
              </div>
              <span
                class="w-10 text-right font-mono"
                :class="bar.crossings === 3 ? 'font-medium text-primary' : 'text-muted-foreground'"
              >
                {{ (bar.prob * 100).toFixed(1) }}%
              </span>
            </div>
          </div>
        </div>
        <p class="text-xs leading-relaxed text-muted-foreground">
          {{ panel.caption }}
        </p>
      </div>
    </div>
  </figure>
</template>

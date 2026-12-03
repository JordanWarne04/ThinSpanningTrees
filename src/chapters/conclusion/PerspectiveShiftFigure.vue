<script setup lang="ts">
/**
 * Editorial side-by-side pipeline diagram contrasting the 2010 thin-tree
 * rounding paradigm (Asadpour et al.) against the 2018 local-connectivity
 * paradigm (Svensson, Tarnawski, and Végh).
 */
const PIPELINES = [
  {
    year: '2010',
    title: 'Thin-tree rounding',
    authors: 'Asadpour, Goemans, Madry, Oveis Gharan, Saberi',
    accent: false,
    steps: [
      { label: 'Held-Karp LP primal x*', note: 'fractional shadow of a tour' },
      { label: 'Max-entropy spanning tree T', note: 'must be thin across all 2^(n-1) - 1 cuts' },
      { label: 'Min-cost directed circulation', note: 'repairs degree imbalance globally' },
      { label: 'Eulerian walk + shortcut', note: 'O(log n / log log n)-approximation' },
    ],
  },
  {
    year: '2018',
    title: 'Local connectivity & laminar structure',
    authors: 'Svensson, Tarnawski, Végh',
    accent: true,
    steps: [
      { label: 'Held-Karp LP primal + dual y', note: 'uncross tight cuts into a laminar family L' },
      { label: 'Laminarly weighted reduction', note: 'arc costs become sums of crossed boundaries' },
      { label: 'Backbone + Subtour Partition Cover', note: 'balanced local subtours; no global tree required' },
      { label: 'Local patching + shortcut', note: 'O(1) constant-factor approximation' },
    ],
  },
] as const
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 32</span>
      <span>CHANGING THE INTERMEDIATE PROBLEM</span>
    </div>
    <div
      class="mt-3 grid gap-5 sm:grid-cols-2"
      role="img"
      aria-label="Side-by-side comparison of the 2010 thin-tree rounding pipeline and the
        2018 Svensson-Tarnawski-Vegh local-connectivity pipeline."
    >
      <div
        v-for="pipe in PIPELINES"
        :key="pipe.year"
        class="flex flex-col gap-3 rounded-lg border p-4"
        :class="pipe.accent ? 'border-primary/35 bg-primary/[0.03]' : 'bg-secondary/35'"
      >
        <div>
          <span
            class="font-mono text-[11px]"
            :class="pipe.accent ? 'text-primary' : 'text-muted-foreground'"
          >{{ pipe.year }}</span>
          <h3 class="font-serif text-lg text-foreground">{{ pipe.title }}</h3>
          <p class="text-[11px] text-muted-foreground">{{ pipe.authors }}</p>
        </div>

        <ol class="flex flex-col gap-2">
          <li
            v-for="(step, idx) in pipe.steps"
            :key="step.label"
            class="flex items-start gap-2.5 text-xs"
          >
            <span
              class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px]"
              :class="pipe.accent ? 'bg-primary/15 text-primary' : 'bg-secondary text-foreground'"
            >{{ idx + 1 }}</span>
            <div>
              <div class="font-medium text-foreground">{{ step.label }}</div>
              <div class="text-[11px] text-muted-foreground">{{ step.note }}</div>
            </div>
          </li>
        </ol>
      </div>
    </div>
    <figcaption class="mt-3 text-xs leading-relaxed text-muted-foreground">
      Instead of trying to force a single spanning tree to stay thin on every cut at once,
      the 2018 breakthrough uses the Held-Karp dual to organise the graph into nested
      clusters and replaces the thin-tree intermediate problem with balanced local subtours.
    </figcaption>
  </figure>
</template>

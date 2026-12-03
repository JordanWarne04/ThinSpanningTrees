<script setup lang="ts">
/** Compact clickable roadmap; future chapters are shown but not yet linked. */
const ROUTE = [
  { number: '02', title: 'The problem', id: 'the-problem' },
  { number: '03', title: 'The wall', id: 'complexity' },
  { number: '04', title: 'The relaxation', id: 'relaxation' },
  { number: '05', title: 'The tree', id: 'trees' },
  { number: '06', title: 'Thinness', id: 'thinness' },
  { number: '07', title: 'Making ends meet', id: 'circulation' },
  { number: '08', title: 'What electricity knows', id: 'resistance' },
  { number: '09', title: 'Leaving it to chance', id: 'max-entropy' },
  { number: '10', title: 'A little luck, everywhere', id: 'concentration' },
  { number: '11', title: 'Where electricity falls short', id: 'spectral' },
  { number: '12', title: 'Beyond the trees', id: null },
] as const
</script>

<template>
  <nav aria-label="Article roadmap" class="mt-8 border-t pt-5">
    <p class="mb-3 text-[10px] font-medium tracking-[0.18em] text-muted-foreground" aria-hidden="true">
      THE ROUTE
    </p>
    <ul class="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-[13px]">
      <li v-for="stop in ROUTE" :key="stop.number">
        <a
          v-if="stop.id"
          :href="`#${stop.id}`"
          class="group inline-flex items-baseline gap-1.5 text-foreground transition-colors hover:text-primary"
        >
          <span class="font-mono text-[10px] text-primary">{{ stop.number }}</span>
          <span class="underline-offset-4 group-hover:underline">{{ stop.title }}</span>
        </a>
        <span v-else class="inline-flex items-baseline gap-1.5 text-muted-foreground/70">
          <span class="font-mono text-[10px]">{{ stop.number }}</span>
          <span>{{ stop.title }}</span>
          <span class="text-[10px] tracking-wide">soon</span>
        </span>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'

interface Milestone {
  id: string
  year: string
  authors: string
  ratioExpr: string
  scope: string
  summary: string
  chapterLink: { label: string, href: string } | null
}

const MILESTONES: Milestone[] = [
  {
    id: 'christofides-1976',
    year: '1976',
    authors: 'Christofides (and Serdyukov)',
    ratioExpr: '3/2',
    scope: 'Symmetric metric TSP',
    summary: 'Minimum spanning tree plus minimum-cost perfect matching on odd-degree vertices, then shortcutting an Eulerian circuit. Fails under asymmetry because parity no longer guarantees a directed tour.',
    chapterLink: { label: 'Chapter 05', href: '#trees' },
  },
  {
    id: 'fgm-1982',
    year: '1982',
    authors: 'Frieze, Galbiati, and Maffioli',
    ratioExpr: '\\log_2 n',
    scope: 'Metric ATSP',
    summary: 'Repeatedly solve the minimum-cost cycle cover (assignment problem), pick one representative per cycle, and recurse. Held the asymptotic record for nearly thirty years.',
    chapterLink: { label: 'Chapter 02', href: '#the-problem' },
  },
  {
    id: 'agmos-2010',
    year: '2010',
    authors: 'Asadpour, Goemans, Madry, Oveis Gharan, and Saberi',
    ratioExpr: 'O\\!\\left(\\frac{\\log n}{\\log \\log n}\\right)',
    scope: 'Metric ATSP',
    summary: 'Sample a maximum-entropy spanning tree matching the scaled Held-Karp shadow, then repair degree imbalances via minimum-cost directed circulation. Broke the thirty-year O(log n) barrier.',
    chapterLink: { label: 'Chapters 07 to 10', href: '#concentration' },
  },
  {
    id: 'ao-2015',
    year: '2015',
    authors: 'Anari and Oveis Gharan',
    ratioExpr: 'O(\\mathrm{polylog}\\log n)',
    scope: 'Held-Karp integrality gap (ATSP)',
    summary: 'Used Kadison-Singer and interlacing polynomials to prove the existence of spectrally thin trees when effective resistances are small, tightening the integrality gap while exposing the spectral barrier.',
    chapterLink: { label: 'Chapter 11', href: '#spectral' },
  },
  {
    id: 'stv-2018',
    year: '2018',
    authors: 'Svensson, Tarnawski, and Végh',
    ratioExpr: 'O(1) \\; (506)',
    scope: 'Metric ATSP',
    summary: 'Achieved the first constant-factor polynomial-time approximation for metric ATSP without relying on thin spanning trees, using Held-Karp dual structure, laminar reductions, and local connectivity.',
    chapterLink: { label: 'Chapter 12', href: '#conclusion' },
  },
  {
    id: 'tv-2020',
    year: '2020',
    authors: 'Traub and Vygen',
    ratioExpr: '22 + \\varepsilon',
    scope: 'Metric ATSP',
    summary: 'Refined the Svensson-Tarnawski-Végh framework by tightening the reduction to vertebrate pairs and local-connectivity instances, bringing the constant factor down to 22 + ε.',
    chapterLink: null,
  },
  {
    id: 'frontier-2026',
    year: '2026',
    authors: 'Recent preprints (under scrutiny)',
    ratioExpr: 'O(1/k)\\text{?}',
    scope: 'Thin-tree & rounding frontier',
    summary: 'A September 2026 OpenAI manuscript claimed a proof of the unweighted strong thin-tree conjecture (not yet established peer-reviewed consensus); November 2026 work by Blauth and Zenklusen gave cost-preserving rounding for laminarly-thin trees.',
    chapterLink: null,
  },
]

const selectedId = ref<string>('stv-2018')
const active = computed(() =>
  MILESTONES.find(m => m.id === selectedId.value) ?? MILESTONES[0]!)
</script>

<template>
  <div class="figure-panel" role="group" aria-label="Historical milestones in ATSP approximation">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 35</span>
      <span>THE ARC OF ATSP APPROXIMATION</span>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Select milestone">
      <Button
        v-for="item in MILESTONES"
        :key="item.id"
        variant="outline"
        size="sm"
        :aria-pressed="selectedId === item.id"
        :class="selectedId === item.id ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary' : ''"
        @click="selectedId = item.id"
      >
        <span class="font-mono text-[11px]">{{ item.year }}</span>
      </Button>
    </div>

    <div class="mt-4 rounded-md border bg-secondary/40 p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <span class="font-mono text-xs text-primary">{{ active.year }}</span>
          <h3 class="mt-0.5 font-serif text-xl text-foreground">
            {{ active.authors }}
          </h3>
          <p class="mt-0.5 text-[11px] tracking-wide text-muted-foreground uppercase">
            {{ active.scope }}
          </p>
        </div>
        <div class="rounded-md border bg-background px-3 py-1.5 text-sm text-primary">
          <MathExpression :expr="active.ratioExpr" />
        </div>
      </div>

      <p class="mt-3 text-sm leading-relaxed text-muted-foreground">
        {{ active.summary }}
      </p>

      <div v-if="active.chapterLink" class="mt-3">
        <a
          :href="active.chapterLink.href"
          class="text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Revisit {{ active.chapterLink.label }} →
        </a>
      </div>
    </div>

    <p class="mt-4 text-xs leading-relaxed text-muted-foreground">
      Click any year to trace how ATSP approximation moved from cycle covers (1982) through
      maximum-entropy thin spanning trees (2010) to laminar dual decompositions (2018) and
      the <MathExpression expr="22 + \varepsilon" /> constant-factor algorithm (2020).
    </p>
  </div>
</template>

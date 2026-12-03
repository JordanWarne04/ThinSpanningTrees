<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed, ref } from 'vue'
import {
  bruteForceOperations,
  estimatedSeconds,
  heldKarpOperations,
  tourCount,
} from '@/algorithms/complexity'
import MathExpression from '@/components/math/MathExpression.vue'
import { Slider } from '@/components/ui/slider'
import { formatDuration, toScientificParts } from '@/lib/format'
import BruteForceChart from './BruteForceChart.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.15 },
  transition: { duration: 0.55 },
}))

const cities = ref([24])
const n = computed(() => cities.value[0] ?? 24)

const toursExpr = computed(() => {
  const count = tourCount(n.value)
  if (count < 1e9) {
    return `${count.toLocaleString('en-US')}`
  }
  const { mantissa, exponent } = toScientificParts(count)
  return `\\approx ${mantissa} \\times 10^{${exponent}}`
})
interface DurationParts {
  exponent?: string
  text: string
}

/** Split "10^54 × …" durations so the exponent can render as a superscript. */
function durationParts(seconds: number): DurationParts {
  const text = formatDuration(seconds)
  const match = /^10\^(\d+) (× .+)$/.exec(text)
  return match ? { exponent: match[1], text: ` ${match[2]}` } : { text }
}

const bruteForceTime = computed(() => durationParts(estimatedSeconds(bruteForceOperations(n.value))))
const heldKarpTime = computed(() => durationParts(estimatedSeconds(heldKarpOperations(n.value))))
</script>

<template>
  <motion.section
    id="the-problem"
    class="chapter"
    aria-labelledby="atsp-definition-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">02 /</span>
      <h2 id="atsp-definition-title">Every road has a direction.</h2>
    </div>
    <div class="chapter-prose">
      <p>
        Picture a courier with parcels for <MathExpression expr="n" /> addresses: leave the depot,
        visit every address exactly once, come back. One-way streets, rush-hour lanes, and hills
        mean that going from <MathExpression expr="u" /> to <MathExpression expr="v" /> rarely
        costs the same as coming back. That broken symmetry gives the problem its name.
      </p>
      <div class="definition-card">
        <p class="definition-title">Definition: Asymmetric Travelling Salesman Problem</p>
        <p>
          Given <MathExpression expr="n" /> cities and a cost
          <MathExpression expr="c(u, v) \ge 0" /> for each ordered pair, where
          <MathExpression expr="c(u, v)" /> and <MathExpression expr="c(v, u)" /> may differ,
          find a tour that visits every city exactly once and returns to its start, of minimum
          total cost:
        </p>
        <MathExpression
          block
          expr="\min_{\sigma \in S_n} \; \sum_{i=1}^{n} c\big(\sigma(i),\, \sigma(i+1)\big), \qquad \sigma(n+1) := \sigma(1)"
        />
      </div>
      <p>
        Throughout this article we study <strong>metric ATSP</strong>, where travel
        costs satisfy the <strong>directed triangle inequality</strong>:
        <MathExpression expr="c(u, w) \le c(u, v) + c(v, w)" /> for all cities
        <MathExpression expr="u, v, w" /> (taking a detour through an intermediate city
        is never cheaper than going directly). Without this assumption, no polynomial-time
        algorithm can approximate ATSP within any polynomial factor unless
        <MathExpression expr="\mathrm{P} = \mathrm{NP}" />. Equivalently, metric ATSP
        asks for a shortest closed walk visiting every city at least once, because
        repeated visits can always be shortcut without increasing cost.
      </p>
      <p>
        When <MathExpression expr="c(u, v) = c(v, u)" /> for every pair, this reduces to
        classical symmetric TSP, so ATSP is at least as hard. The asymmetry breaks the
        undirected parity structure that classical tools rely on, and for decades kept
        the best approximation guarantees far behind the symmetric case. Before turning
        to relaxations and spanning trees, let us see why exact enumeration fails.
      </p>
    </div>
  </motion.section>

  <motion.section
    id="complexity"
    class="chapter"
    aria-labelledby="atsp-complexity-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">03 /</span>
      <h2 id="atsp-complexity-title">The factorial wall.</h2>
    </div>
    <div class="chapter-prose">
      <p>
        ATSP is NP-hard: nobody knows a polynomial-time algorithm, and its decision version is
        NP-complete. The naive attack fixes a home city and tries every ordering of the rest:
        <MathExpression expr="(n-1)!" /> tours, each costing <MathExpression expr="n" /> additions.
        The classical exact algorithm, Held-Karp dynamic programming from 1962, needs
        <MathExpression expr="\Theta(n^2 \, 2^n)" /> steps, an enormous improvement that is
        still exponential.
      </p>
      <p>
        How steep is factorial growth in practice? As an illustrative order-of-magnitude
        model, suppose a machine performs <MathExpression expr="10^{10}" /> simple
        operations per second (ignoring pruning heuristics used by modern branch-and-cut
        solvers):
      </p>
    </div>

    <figure class="figure-panel">
      <div class="figure-label" aria-hidden="true">
        <span>FIG. 03</span>
        <span>THE PRICE OF CERTAINTY</span>
      </div>
      <BruteForceChart />
      <figcaption class="mt-4 text-xs leading-relaxed text-muted-foreground">
        Illustrative wall-clock estimates for naive enumeration and Held-Karp dynamic
        programming, assuming 10<sup>10</sup> operations per second. The vertical axis
        is logarithmic: each gridline step multiplies the time by a thousand.
      </figcaption>
    </figure>

    <div class="figure-panel" role="group" aria-labelledby="brute-force-lab-title">
      <div class="figure-label" aria-hidden="true">
        <span>FIG. 04</span>
        <span>TRY IT YOURSELF</span>
      </div>
      <p id="brute-force-lab-title" class="mt-4 text-sm text-foreground">
        Drag to choose a number of cities, currently
        <strong class="text-primary">{{ n }}</strong>, and see what certainty would cost.
      </p>
      <Slider
        v-model="cities"
        class="my-6"
        :min="4"
        :max="100"
        :step="1"
        aria-label="Number of cities"
      />
      <dl class="stat-grid">
        <div>
          <dt class="stat-label">DISTINCT TOURS</dt>
          <dd class="stat-value"><MathExpression :expr="toursExpr" /></dd>
        </div>
        <div>
          <dt class="stat-label">BRUTE FORCE</dt>
          <dd class="stat-value text-primary">
            <template v-if="bruteForceTime.exponent">10<sup>{{ bruteForceTime.exponent }}</sup></template>{{ bruteForceTime.text }}
          </dd>
        </div>
        <div>
          <dt class="stat-label">HELD-KARP</dt>
          <dd class="stat-value">
            <template v-if="heldKarpTime.exponent">10<sup>{{ heldKarpTime.exponent }}</sup></template>{{ heldKarpTime.text }}
          </dd>
        </div>
      </dl>
      <p class="mt-5 text-xs leading-relaxed text-muted-foreground">
        Estimates at 10<sup>10</sup> operations per second. Somewhere around twenty cities,
        brute force leaves the realm of patience; around twenty-seven, it leaves the realm
        of physics.
      </p>
    </div>
  </motion.section>
</template>

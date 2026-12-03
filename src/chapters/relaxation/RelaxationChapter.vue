<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import LpDemo from './LpDemo.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.15 },
  transition: { duration: 0.55 },
}))
</script>

<template>
  <motion.section
    id="relaxation"
    class="chapter"
    aria-labelledby="relaxation-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">04 /</span>
      <h2 id="relaxation-title">If you can't be exact, relax.</h2>
    </div>
    <div class="chapter-prose">
      <p>
        The factorial wall will not move, so we move instead: we change the question.
        Rather than asking <em>which tour?</em>, we ask <em>how much should each road
        carry?</em> Give every road <MathExpression expr="u \to v" /> a number
        <MathExpression expr="x_{uv} \in [0, 1]" />, its share of the journey. A genuine
        tour is the special case where every share is 0 or 1. Letting the shares be
        fractional yields the <strong>Held-Karp relaxation</strong>:
      </p>
      <div class="definition-card">
        <p class="definition-title">The Held-Karp linear program</p>
        <p>
          Every city is left once and entered once, and no group of cities is cut off
          from the rest:
        </p>
        <MathExpression
          block
          expr="\begin{aligned}
            \min_{x \ge 0} \quad & \sum_{u \ne v} c(u, v)\, x_{uv} \\[4pt]
            \text{such that} \quad & \sum_{v \ne u} x_{uv} = \sum_{v \ne u} x_{vu} = 1
              \quad && \text{for every city } u, \\[4pt]
            & \sum_{u \in S,\; v \notin S} x_{uv} \ge 1
              && \text{for every } \varnothing \ne S \subsetneq V.
          \end{aligned}"
        />
      </div>
      <p>
        Notice why the second family of constraints is essential. Requiring only
        <MathExpression expr="\sum_{v \ne u} x_{uv} = \sum_{v \ne u} x_{vu} = 1" /> at
        every city would allow <strong>disconnected cycle covers</strong> (for example,
        two separate four-city loops instead of one eight-city tour). The cut
        constraints <MathExpression expr="\sum_{u \in S, v \notin S} x_{uv} \ge 1" />
        eliminate all such subtours by forcing at least one unit of flow to leave every
        non-empty proper subset <MathExpression expr="S" />.
      </p>
      <p>
        There are <MathExpression expr="2^n - 2" /> of those cut constraints, and yet
        this linear program is solvable in polynomial time. Given any candidate
        <MathExpression expr="x" />, a minimum-cut computation either certifies that all
        cuts are satisfied or exhibits a violated one, and that separation routine is all
        the ellipsoid method needs. Since every tour satisfies the constraints, the LP
        optimum is a <strong>lower bound</strong> on every tour. But the relaxation is
        allowed to hedge: to split its bet across several roads in fractions no real
        journey could follow.
      </p>
    </div>

    <LpDemo />

    <div class="chapter-prose mt-10">
      <p>
        That hedge is not a bug; it is the main character. The fractional optimum
        <MathExpression expr="x^*" /> is a perfectly balanced, perfectly connected
        <em>shadow</em> of a tour: cheap, but unreal. The entire strategy from here on
        is to round the shadow back into something concrete. The instrument for that
        will be a spanning tree that respects <MathExpression expr="x^*" /> on every
        cut: a <strong>thin</strong> tree. First, though: why trees at all?
      </p>
    </div>
  </motion.section>
</template>

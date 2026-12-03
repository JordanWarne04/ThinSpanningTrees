<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import RoundingDemo from './RoundingDemo.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.08 },
  transition: { duration: 0.55 },
}))
</script>

<template>
  <motion.section
    id="circulation"
    class="chapter"
    aria-labelledby="circulation-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">07 /</span>
      <h2 id="circulation-title">Making ends meet.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        We now have all three characters on stage: the fractional shadow
        <MathExpression expr="x^*" /> from the Held-Karp relaxation, a spanning tree
        <MathExpression expr="T" /> that is <MathExpression expr="\alpha" />-thin with
        respect to the shadow, and the tour we are trying to build. How does thinness
        actually pay for the return trips?
      </p>
      <p>
        First, orient each edge of <MathExpression expr="T" /> in whichever direction
        is cheaper, giving an oriented tree <MathExpression expr="\vec{T}" /> of cost
        <MathExpression expr="c(\vec{T}) = \beta \cdot \mathrm{LP}" />. At most cities,
        outgoing and incoming tree edges will not match.
      </p>
      <p>
        Every time our courier arrives at a city, there must be a road available to
        leave it again. If the entire network is connected and every city has equally
        many incoming and outgoing arcs, we can arrange all those arcs into one closed
        journey. To repair <MathExpression expr="\vec{T}" />, we therefore buy the
        cheapest additional directed arcs that restore that balance at every city.
        Together, the tree arcs and the purchased arcs form a
        <strong>directed circulation</strong> containing the tree.
      </p>
      <p>
        Step through the full rounding pipeline below on the metric closure of our
        eight-city instance from chapter 04.
      </p>
    </div>

    <RoundingDemo />

    <div class="chapter-prose mt-10">
      <p>
        Why can we guarantee that the augmentation bill will not grow arbitrarily large
        relative to the LP optimum? Return to the fence picture. Across any cut
        <MathExpression expr="\delta(S)" />, the directional imbalance of the oriented
        tree <MathExpression expr="\vec{T}" /> is bounded above by its total number of
        undirected crossings <MathExpression expr="|T \cap \delta(S)|" />. Since
        <MathExpression expr="T" /> is <MathExpression expr="\alpha" />-thin against
        the symmetrised shadow <MathExpression expr="z(u, v) = x^*_{uv} + x^*_{vu}" />,
        that debt is at most <MathExpression expr="\alpha \cdot z(\delta(S))" />.
        Meanwhile, the fractional shadow <MathExpression expr="x^*" /> is balanced at
        every city, so it sends equal traffic out of <MathExpression expr="S" /> and
        back into <MathExpression expr="S" />: half of <MathExpression expr="z(\delta(S))" />
        goes each way. Scaling the shadow by <MathExpression expr="2\alpha" /> therefore
        gives enough return capacity across <em>every</em> cut simultaneously.
      </p>
      <p>
        It is worth separating the <strong>existence proof</strong> from the
        <strong>algorithm</strong>. When computing the tour, we never construct
        fractional upper bounds: we simply solve the uncapacitated minimum-cost
        circulation LP containing <MathExpression expr="\vec{T}" />. The upper bounds
        appear only in the proof, via Hoffman's theorem, as a mathematical certificate
        that an affordable circulation exists.
      </p>

      <div class="definition-card">
        <p class="definition-title">
          Hoffman's circulation theorem and the <MathExpression expr="(2\alpha + \beta)" /> bound
        </p>
        <p>
          In a directed graph with arc lower bounds <MathExpression expr="\ell(a)" />
          and upper bounds <MathExpression expr="u(a)" />, a circulation
          <MathExpression expr="\ell \le f \le u" /> exists if and only if for every
          subset <MathExpression expr="\varnothing \ne S \subsetneq V" />,
        </p>
        <MathExpression
          block
          expr="\ell\big(\delta^-(S)\big) \;\le\; u\big(\delta^+(S)\big)."
        />
        <p>
          Applied to an <MathExpression expr="\alpha" />-thin tree of oriented cost
          <MathExpression expr="\beta \cdot \mathrm{LP}" />, this guarantees an integer
          circulation, and after shortcutting a metric ATSP tour, of cost at most
        </p>
        <MathExpression
          block
          expr="c(\mathrm{tour}) \;\le\; c(f^*) \;\le\; (2\alpha + \beta)\,\mathrm{LP} \;\le\; (2\alpha + \beta)\,\mathrm{OPT}."
        />
      </div>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand the full derivation
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            Set lower bounds <MathExpression expr="\ell(a) = 1" /> for
            <MathExpression expr="a \in \vec{T}" /> and
            <MathExpression expr="\ell(a) = 0" /> otherwise, and upper bounds
            <MathExpression expr="u(a) = \ell(a) + 2\alpha \, x^*_a" />.
          </p>
          <p>
            Because <MathExpression expr="x^*" /> satisfies
            <MathExpression expr="x^*(\delta^+(v)) = x^*(\delta^-(v))" /> at every
            vertex, summing over <MathExpression expr="S" /> gives
            <MathExpression expr="x^*(\delta^+(S)) = x^*(\delta^-(S))" />, so
            <MathExpression expr="z(\delta(S)) = 2\, x^*(\delta^+(S))" />.
          </p>
          <p>
            By <MathExpression expr="\alpha" />-thinness of <MathExpression expr="T" />,
            every proper cut <MathExpression expr="S" /> satisfies
          </p>
          <MathExpression
            block
            expr="\ell(\delta^-(S)) \;\le\; |T \cap \delta(S)| \;\le\; \alpha\, z(\delta(S)) \;=\; 2\alpha\, x^*(\delta^+(S)) \;\le\; u(\delta^+(S))."
          />
          <p>
            Hoffman's theorem therefore yields a feasible fractional circulation
            <MathExpression expr="f" /> with cost at most
            <MathExpression expr="c(\vec{T}) + 2\alpha\, c(x^*) = (2\alpha + \beta)\,\mathrm{LP}" />.
            Dropping the upper bounds leaves an uncapacitated minimum-cost circulation
            LP with integer lower bounds <MathExpression expr="\ell \in \{0, 1\}^A" />.
            Its node-arc incidence matrix is totally unimodular, so the optimal basic
            solution <MathExpression expr="f^*" /> is automatically integer and costs at
            most <MathExpression expr="c(f)" />.
          </p>
          <p>
            Since <MathExpression expr="f^*" /> contains the spanning tree
            <MathExpression expr="\vec{T}" /> and balances in- and out-degrees at every
            city, it is Eulerian. Walking an Eulerian circuit and shortcutting repeated
            cities cannot increase cost under the directed triangle inequality, giving a
            tour of cost at most <MathExpression expr="(2\alpha + \beta)\,\mathrm{LP}" />.
          </p>
        </div>
      </details>

      <p>
        We have reduced the task of approximating ATSP to finding a cheap, thin
        spanning tree.
      </p>
      <p>
        On eight cities, we can compare hand-picked trees and inspect every cut.
        Computing exact thinness requires maximising a ratio over all cuts; our
        exhaustive method scales exponentially, so this approach quickly becomes
        impractical as the graph grows.
      </p>
      <p>
        What if, instead of searching for the perfect tree, we sampled one at random?
        Not just any random tree, of course. We would like edges that carry a lot of
        fractional traffic to appear frequently, and edges that carry little traffic
        to appear rarely. In other words, we want to control the probability that each
        edge belongs to our tree.
      </p>
      <p>
        But how do we calculate such a probability? An edge might look important when
        considered alone, yet be almost redundant because many alternative paths
        connect its endpoints. Remarkably, there is a physical quantity that captures
        precisely this distinction.
      </p>
      <p>
        Imagine replacing every edge of our graph with an electrical resistor.
      </p>
    </div>
  </motion.section>
</template>

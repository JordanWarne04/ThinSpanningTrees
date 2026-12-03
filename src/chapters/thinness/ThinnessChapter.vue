<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import CutExplorer from '@/components/graph/CutExplorer.vue'
import MathExpression from '@/components/math/MathExpression.vue'
import FenceBalanceFigure from './FenceBalanceFigure.vue'
import { RING_EDGES, RING_INITIAL_SELECTION, RING_POINTS, RING_TREES } from './ringGraph'
import ShadowCutExplorer from './ShadowCutExplorer.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.1 },
  transition: { duration: 0.55 },
}))
</script>

<template>
  <motion.section
    id="thinness"
    class="chapter"
    aria-labelledby="thinness-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">06 /</span>
      <h2 id="thinness-title">The art of being thin.</h2>
    </div>
    <div class="chapter-prose">
      <p>
        A spanning tree connects every city. But connectivity alone does not give us a
        journey: we still need to find a way back.
      </p>
      <p>
        Imagine drawing a fence around a group of cities. Whenever a closed journey
        leaves that group, it must eventually return. It cannot cross the fence three
        times going out and only once coming back.
      </p>
      <p>
        An oriented spanning tree has no such obligation. It might cross the fence
        three times going out and never come back. To turn it into a closed journey,
        we must purchase additional roads to repair that imbalance.
      </p>
      <FenceBalanceFigure />
      <p>
        Think of these missing return crossings as a debt. The more crossings our tree
        creates in one direction, the larger the debt we may have to repay.
      </p>
      <p>
        Fortunately, we already have something that can help us: the fractional
        solution from earlier. It describes a balanced network of traffic whose total
        cost we know. Could we use that network to repair our tree without spending
        too much?
      </p>
      <p>
        That depends on how demanding our tree is. If it creates a large imbalance
        across a boundary where the fractional solution carries very little traffic,
        we may need to multiply that traffic many times over. But if the tree uses
        only a small amount of connectivity relative to what the fractional solution
        provides, the repair becomes easier to afford.
      </p>
      <p>
        And this must work everywhere. Checking individual cities is not enough: an
        entire neighbourhood can collectively create a large imbalance across its
        boundary, even when each city looks perfectly reasonable on its own.
      </p>
      <p>
        This brings us to <strong>cuts</strong>. For any group of cities
        <MathExpression expr="S" />, the cut <MathExpression expr="\delta(S)" />
        consists of all edges connecting that group to the rest of the graph. We want
        a tree that connects every city without demanding disproportionately much
        connectivity across any cut. Such a tree is called <em>thin</em>.
      </p>
      <p>
        Try it below on an eight-city graph where every city has four roads. Click
        cities to draw your own fence <MathExpression expr="S" />, then switch between
        three spanning trees. Notice in particular the <em>Outer path</em>: at every
        single city it uses at most 2 of the 4 roads (ratio 0.50), yet hit
        <strong>Worst cut</strong> and a multi-city fence jumps to 7 out of 8 (0.88).
      </p>
    </div>

    <CutExplorer
      figure-number="FIG. 09"
      figure-title="CUTS AND CROSSINGS"
      :points="RING_POINTS"
      :edges="RING_EDGES"
      :trees="RING_TREES"
      :initial-selection="RING_INITIAL_SELECTION"
      caption="Eight cities, each with four roads (outer ring plus skip-one chords); every
        edge counts one. Solid dark edges belong to the selected spanning tree;
        highlighted edges are tree edges crossing your cut, and grey edges are the other
        graph edges crossing it. The number next to each tree name is its worst ratio
        over all 127 proper cuts, found by checking every one of them."
    />

    <div class="chapter-prose mt-10">
      <p>
        Notice the two different quantities at the bottom of the figure. A single
        choice of <MathExpression expr="S" /> gives the ratio for <em>that</em> fence
        alone. Changing <MathExpression expr="S" /> changes the ratio, sometimes
        dramatically. To guarantee that no bottleneck anywhere on the map is overloaded,
        we have to take the worst ratio over every possible fence at once. That worst
        ratio is what we call thinness:
      </p>
      <div class="definition-card">
        <p class="definition-title">Definition: thin spanning tree</p>
        <p>
          Fix non-negative weights <MathExpression expr="z" /> on the edges of a graph.
          A spanning tree <MathExpression expr="T" /> is
          <MathExpression expr="\alpha" />-<strong>thin</strong> with respect to
          <MathExpression expr="z" /> if, for every non-empty proper subset
          <MathExpression expr="S" /> of vertices,
        </p>
        <MathExpression
          block
          expr="\big|\, T \cap \delta(S) \,\big| \;\le\; \alpha \cdot z\big(\delta(S)\big)."
        />
        <p>
          The <strong>thinness</strong> of <MathExpression expr="T" /> is the smallest
          such <MathExpression expr="\alpha" />: the worst ratio over all
          <MathExpression expr="2^{n-1} - 1" /> cuts.
        </p>
      </div>
      <p>
        In FIG. 09, every road counted as 1, as if all roads were equally cheap to use
        for repairs. In ATSP they are not: some roads are cheap and some are
        prohibitively expensive. This is where our second character returns. The
        Held-Karp shadow <MathExpression expr="x^*" /> already tells us how much
        capacity a cheap, balanced solution budgets across every cut. If we set each
        undirected edge's weight to the shadow mass on it,
        <MathExpression expr="z(u, v) = x^*_{uv} + x^*_{vu}" />, then a tree that is
        thin with respect to <MathExpression expr="z" /> never creates more crossings
        across any cut than the cheap shadow can support there.
      </p>
      <p>
        The explorer below uses the eight-city instance from chapter 04, comparing a
        spanning tree grown greedily along the shadow's heaviest edges against one grown
        along its lightest.
      </p>
    </div>

    <ShadowCutExplorer />

    <div class="chapter-prose mt-10">
      <p>
        Why is thinness a <strong>sufficient</strong> condition for controlling the
        repair cost (even if not strictly necessary)? Across any cut
        <MathExpression expr="\delta(S)" />, the directional imbalance of an oriented
        tree <MathExpression expr="\vec{T}" /> is
        <MathExpression expr="\big|\,|\vec{T} \cap \delta^+(S)| - |\vec{T} \cap \delta^-(S)|\,\big|" />,
        which can never exceed the total number of undirected tree crossings
        <MathExpression expr="|T \cap \delta(S)|" />. Because the fractional shadow
        <MathExpression expr="x^*" /> is balanced across every cut, bounding
        <MathExpression expr="|T \cap \delta(S)| \le \alpha \cdot z(\delta(S))" />
        guarantees that the repair bill stays within a factor of
        <MathExpression expr="2\alpha" /> of the LP optimum, regardless of how
        <MathExpression expr="T" /> is oriented. Chapter 07 turns that intuition into a
        complete rounding algorithm and proof.
      </p>
    </div>
  </motion.section>
</template>

<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import ChristofidesDemo from './ChristofidesDemo.vue'
import MatchingHalfFigure from './MatchingHalfFigure.vue'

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
    id="trees"
    class="chapter"
    aria-labelledby="trees-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">05 /</span>
      <h2 id="trees-title">The tree beneath the tour.</h2>
    </div>
    <div class="chapter-prose">
      <p>
        Why would trees have anything to do with tours? Delete a single edge from the
        optimal tour and what remains is a spanning path, which is a spanning tree. The
        cheapest spanning tree can only cost less, so
        <MathExpression expr="\mathrm{MST} \le \mathrm{OPT}" />. That makes trees
        doubly precious: they are a lower bound you can actually compute, greedily, in
        near-linear time, and they are a connected skeleton touching every city. The
        only thing a tree lacks is <em>tour-ness</em>: some cities end up with an odd
        number of tree edges, and a closed walk must leave every city as often as it
        arrives.
      </p>
      <p>
        One standing assumption before the recipe. Costs in this chapter are
        <strong>metric</strong>: going directly is never worse than taking a detour,
        <MathExpression expr="c(u, w) \le c(u, v) + c(v, w)" /> for all cities. This is
        the triangle inequality; plain distances in the plane, like in the demo below,
        satisfy it automatically. Every time a "shortcut" appears in what follows, it is
        this inequality doing the work: without it, skipping a city could make a walk
        <em>more</em> expensive, and the whole argument would collapse.
      </p>
      <div class="definition-card">
        <p class="definition-title">The Christofides recipe (1976), symmetric metric costs</p>
        <p>
          Grow a minimum spanning tree (cost at most <MathExpression expr="\mathrm{OPT}" />).
          Collect the vertices of odd degree; there is always an even number of them. Add
          the cheapest perfect matching on those vertices, which costs at most
          <MathExpression expr="\mathrm{OPT}/2" /> for a reason worth its own paragraph
          below. Every degree is now even, so an Eulerian circuit exists; walk it and skip
          cities already visited. The triangle inequality guarantees the skips only
          shorten the walk:
        </p>
        <MathExpression
          block
          expr="\mathrm{tour} \;\le\; \mathrm{MST} + \mathrm{matching} \;\le\; \mathrm{OPT} + \tfrac{1}{2}\,\mathrm{OPT} \;=\; \tfrac{3}{2}\,\mathrm{OPT}."
        />
      </div>
      <p>
        Two words in that recipe deserve a slower pass. A <strong>perfect matching</strong>
        on the odd vertices simply pairs them up: every odd vertex gets exactly one
        partner, and we add the direct edge between the two. Since each odd vertex gains
        exactly one new edge, its degree flips from odd to even, which is precisely the
        repair the tree needed.
      </p>
      <p>
        And the half? Walk along the <em>optimal</em> tour and write down the odd
        vertices in the order the tour visits them:
        <MathExpression expr="o_1, o_2, \dots, o_{2k}" />. Connecting them in this
        cyclic order costs at most <MathExpression expr="\mathrm{OPT}" />, because each
        connection is a shortcut across a stretch of the tour, and by the triangle
        inequality a shortcut never costs more than the stretch it replaces. Now notice
        that a cycle
        on an even number of vertices is just two perfect matchings interleaved: the
        1st, 3rd, 5th, &hellip; edges form one, the 2nd, 4th, 6th, &hellip; edges form
        the other.
      </p>
      <MatchingHalfFigure />
      <MathExpression
        block
        expr="\underbrace{M_1}_{o_1 o_2,\; o_3 o_4,\;\dots} + \underbrace{M_2}_{o_2 o_3,\; o_4 o_5,\;\dots} \;\le\; \mathrm{OPT} \quad\Longrightarrow\quad \min(M_1, M_2) \;\le\; \tfrac{1}{2}\,\mathrm{OPT}."
      />
      <p>
        The two matchings together cost at most <MathExpression expr="\mathrm{OPT}" />,
        so the cheaper of the two costs at most half of it, and the cheapest matching of
        all can only do better. That is the entire source of the famous
        <MathExpression expr="3/2" />.
      </p>
      <p>
        That ratio, from 1976, is still essentially the best known guarantee for
        the symmetric problem. The record, set in 2020, improves it by about
        <MathExpression expr="10^{-36}" />. Try the recipe yourself:
      </p>
    </div>

    <ChristofidesDemo />

    <div class="chapter-prose mt-10">
      <p>
        Now watch where the recipe breaks under asymmetry. The triangle inequality
        itself survives: metric ATSP assumes its directed form, and shortcutting an
        Eulerian walk works exactly as before. What breaks is the role of parity. A
        directed journey must <em>enter</em> each city exactly as often as it
        <em>leaves</em>, so the currency is balance,
        <MathExpression expr="\deg^{+}(v) = \deg^{-}(v)" />, not evenness, and pairing
        up odd corners with a matching has no directed counterpart. A spanning tree can
        be oriented, but nothing guarantees its in- and out-degrees line up; repairing
        the imbalance means adding a directed <em>circulation</em> on top of the tree,
        and for an arbitrary tree that circulation can be ruinously expensive. The
        augmentation bill is guaranteed to stay bounded whenever the tree, on every cut,
        uses few edges compared to what the fractional shadow
        <MathExpression expr="x^*" /> ships across that cut. That property has a name:
        thinness. It is the subject of the next chapter.
      </p>
    </div>
  </motion.section>
</template>

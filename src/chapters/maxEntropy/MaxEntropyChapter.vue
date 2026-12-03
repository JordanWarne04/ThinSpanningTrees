<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import CoinEntropyFigure from './CoinEntropyFigure.vue'
import EntropyDiamondFigure from './EntropyDiamondFigure.vue'
import ManualTriangleFit from './ManualTriangleFit.vue'
import MarginalFittingDemo from './MarginalFittingDemo.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.04 },
  transition: { duration: 0.55 },
}))
</script>

<template>
  <motion.section
    id="max-entropy"
    class="chapter"
    aria-labelledby="max-entropy-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">09 /</span>
      <h2 id="max-entropy-title">Leaving it to chance.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        At the end of chapter 08 we hit an immediate arithmetic constraint: the
        symmetrised Held-Karp shadow <MathExpression expr="z_e = x^*_{uv} + x^*_{vu}" />
        sums to <MathExpression expr="n" />, whereas any distribution over spanning
        trees must have edge inclusion probabilities summing to
        <MathExpression expr="n - 1" />. Scaling down to
        <MathExpression expr="p = (1 - 1/n)z" /> fixes the total sum.
      </p>
      <p>
        Before asking how to match <MathExpression expr="p" />, pause and ask a simpler
        question: if we specify the inclusion probability
        <MathExpression expr="p_e = \Pr[e \in T]" /> of every individual edge, does
        that uniquely determine the random spanning tree?
      </p>
      <p>
        In general, edge inclusion probabilities do not uniquely determine a
        probability distribution over spanning trees. Different distributions can share
        identical marginals while exhibiting different dependencies between edges, and
        consequently behave very differently across a cut. Look at two distributions on
        a four-vertex diamond (a 4-cycle plus one diagonal, 8 spanning trees in all):
      </p>
      <EntropyDiamondFigure />

      <p>
        Both distributions hit the same edge probabilities and the same average number
        of crossings across <MathExpression expr="S = \{A, B\}" />, yet the concentrated
        distribution overloads the cut with all 3 edges twice as often. If we want a
        random spanning tree that avoids unnecessary concentration on a few brittle
        trees, we need a way to measure how evenly a distribution spreads its
        probability mass.
      </p>
      <p>
        That measure is <strong>Shannon entropy</strong>. Start with the simplest
        random experiment: a single coin that lands heads with probability
        <MathExpression expr="p" /> and tails with probability
        <MathExpression expr="1 - p" />. Its entropy is
        <MathExpression expr="H(p) = -p \log p - (1 - p)\log(1 - p)" />. Drag the
        slider below to see how it behaves:
      </p>
    </div>

    <CoinEntropyFigure />

    <div class="chapter-prose mt-10">
      <p>
        The exact same formula measures how evenly a distribution
        <MathExpression expr="\mu" /> spreads its weight across all spanning trees
        <MathExpression expr="T" /> of a graph:
      </p>
      <MathExpression
        block
        expr="H(\mu) \;=\; -\sum_{T} \mu(T) \log \mu(T)."
      />
      <p>
        Before maximising <MathExpression expr="H(\mu)" />, we must check that at least
        one distribution over spanning trees with marginals
        <MathExpression expr="p = (1 - 1/n)z" /> actually exists. To picture the set
        of all achievable edge-probability vectors, return to our unit
        <strong>triangle</strong> on <MathExpression expr="A, B, C" />. It has three
        spanning trees, each represented by a 0/1 indicator vector in
        <MathExpression expr="\mathbb{R}^3" /> (ordered as edges
        <MathExpression expr="AB, BC, CA" />):
      </p>
      <MathExpression
        block
        expr="T_1 \mapsto (1, 1, 0), \qquad T_2 \mapsto (0, 1, 1), \qquad T_3 \mapsto (1, 0, 1)."
      />
      <p>
        Any probability distribution <MathExpression expr="(\mu_1, \mu_2, \mu_3)" />
        over these three trees gives the marginal vector
        <MathExpression expr="p = \mu_1(1,1,0) + \mu_2(0,1,1) + \mu_3(1,0,1)" />, a
        convex combination of the three tree indicators. The set of all such convex
        combinations is the <strong>spanning-tree polytope</strong>
        <MathExpression expr="\mathcal{P}_{\mathrm{ST}}" />.
      </p>
      <p>
        On a general graph, why does our scaled Held-Karp vector
        <MathExpression expr="p = (1 - 1/n)z" /> belong to this polytope? Drop all
        edges with <MathExpression expr="z_e = 0" /> and work on the
        <strong>positive support</strong>
        <MathExpression expr="G_+ = (V, E_+)" /> where
        <MathExpression expr="z_e > 0" />. For any proper subset
        <MathExpression expr="S \subsetneq V" /> with
        <MathExpression expr="2 \le |S| \le n - 1" />, every vertex in
        <MathExpression expr="S" /> has degree <MathExpression expr="2" /> in
        <MathExpression expr="z" />, and every proper cut carries at least
        <MathExpression expr="z(\delta(S)) \ge 2" />. Summing the degrees of vertices
        in <MathExpression expr="S" /> counts every internal edge
        <MathExpression expr="e \in E(S)" /> twice and every cut edge
        <MathExpression expr="e \in \delta(S)" /> once:
      </p>
      <MathExpression
        block
        expr="2\, z(E(S)) + z(\delta(S)) \;=\; \sum_{v \in S} z(\delta(v)) \;=\; 2|S| \quad\Longrightarrow\quad z(E(S)) \;=\; |S| - \tfrac{1}{2}\, z(\delta(S)) \;\le\; |S| - 1."
      />
      <p>
        Multiplying by <MathExpression expr="1 - 1/n" /> makes every internal-edge
        inequality for <MathExpression expr="2 \le |S| \le n - 1" /> strict:
        <MathExpression expr="p(E(S)) \le (1 - 1/n)(|S| - 1) < |S| - 1" />. Meanwhile,
        singleton sets (<MathExpression expr="|S| = 1" />) trivially satisfy the
        equality <MathExpression expr="p(E(S)) = 0 = |S| - 1" />, every edge of
        <MathExpression expr="E_+" /> has <MathExpression expr="p_e > 0" />, and the
        full vertex set satisfies the equality <MathExpression expr="p(E_+) = n - 1" />.
        By Edmonds' spanning-tree polytope theorem, this places
        <MathExpression expr="p" /> strictly in the <strong>relative interior</strong>
        of <MathExpression expr="\mathcal{P}_{\mathrm{ST}}(G_+)" /> (relative to the
        hyperplane <MathExpression expr="\sum_{e \in E_+} p_e = n - 1" />).
      </p>

      <p>
        So a spanning-tree distribution matching <MathExpression expr="p" /> is
        guaranteed to exist. How do we find the one with maximum entropy, and how does
        it connect back to electricity? Notice the inverse problem we now face: chapter
        08 mapped conductances <MathExpression expr="\lambda" /> forward to edge
        probabilities <MathExpression expr="q_e(\lambda) = \lambda_e R_{\mathrm{eff}}(e)" />;
        we now want to go backwards, finding conductances that hit prescribed
        probabilities <MathExpression expr="p_e" />. Try solving it by hand on a
        triangle first:
      </p>
    </div>

    <ManualTriangleFit />

    <div class="chapter-prose mt-10">
      <p>
        Surprisingly, the electrical family from chapter 08 is not just a convenient
        guess for this inverse problem: it is the <em>unique</em> solution to
        maximising Shannon entropy. Think of assigning a personal preference (a
        log-bonus <MathExpression expr="\gamma_e \in \mathbb{R}" />) to each edge
        <MathExpression expr="e" /> to nudge its probability up or down. When you
        maximise <MathExpression expr="H(\mu)" /> subject to
        <MathExpression expr="\Pr[e \in T] = p_e" />, those edge preferences appear as
        Lagrange multipliers, and a tree's probability automatically becomes
        proportional to the exponential of its total preference:
      </p>

      <div class="definition-card">
        <p class="definition-title">Maximum-entropy spanning-tree distribution</p>
        <p>
          For any target vector <MathExpression expr="p" /> in the relative interior of
          <MathExpression expr="\mathcal{P}_{\mathrm{ST}}(G_+)" />, the unique
          distribution maximising <MathExpression expr="H(\mu)" /> subject to
          <MathExpression expr="\Pr_{T \sim \mu}[e \in T] = p_e" /> for all
          <MathExpression expr="e \in E_+" /> is a
          <strong><MathExpression expr="\lambda" />-random spanning tree</strong>
          distribution:
        </p>
        <MathExpression
          block
          expr="\mu^*(T) \;=\; \frac{\prod_{e \in T} \lambda_e}{Z(\lambda)}, \qquad \lambda_e = e^{\gamma_e} > 0, \qquad \lambda_e \, R_{\mathrm{eff}}(e) \;=\; p_e."
        />
      </div>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand the Lagrangian derivation (how edge preferences produce <MathExpression expr="\lambda" />-random trees)
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            We maximise <MathExpression expr="-\sum_T \mu(T) \log \mu(T)" /> over
            <MathExpression expr="\mu(T) > 0" /> subject to
            <MathExpression expr="\sum_T \mu(T) = 1" /> and
            <MathExpression expr="\sum_{T \ni e} \mu(T) = p_e" /> for each
            <MathExpression expr="e \in E_+" />.
          </p>
          <p>
            Attach a preference multiplier <MathExpression expr="\gamma_e" /> to each
            edge constraint and <MathExpression expr="\alpha" /> to normalisation:
          </p>
          <MathExpression
            block
            expr="\mathcal{L}(\mu, \gamma, \alpha) \;=\; -\sum_T \mu(T)\log\mu(T) \;+\; \sum_{e \in E_+} \gamma_e \!\left(\sum_{T \ni e} \mu(T) - p_e\right) \;+\; \alpha\!\left(\sum_T \mu(T) - 1\right)."
          />
          <p>
            Setting <MathExpression expr="\partial \mathcal{L} / \partial \mu(T) = 0" />
            for every spanning tree <MathExpression expr="T" /> gives
          </p>
          <MathExpression
            block
            expr="-\log \mu(T) - 1 + \sum_{e \in T} \gamma_e + \alpha \;=\; 0 \quad\Longrightarrow\quad \mu(T) \;\propto\; \exp\!\left(\sum_{e \in T} \gamma_e\right) \;=\; \prod_{e \in T} \lambda_e,"
          />
          <p>
            with <MathExpression expr="\lambda_e := e^{\gamma_e} > 0" />. The weighted
            electrical spanning-tree distribution emerges directly from maximising
            entropy, with no extra assumptions.
          </p>
        </div>
      </details>

      <p>
        To compute the optimal preferences <MathExpression expr="\gamma^*" />
        automatically, we pass to the <strong>convex dual</strong> objective:
      </p>
      <MathExpression
        block
        expr="g(\gamma) \;=\; \log Z(e^\gamma) - \sum_{e \in E_+} p_e \, \gamma_e, \qquad Z(e^\gamma) = \sum_{T} \prod_{e \in T} e^{\gamma_e}."
      />
      <p>
        Why is <MathExpression expr="g(\gamma)" /> so friendly to optimise? First, from
        chapter 08's Matrix-Tree derivative, its gradient is simply the marginal error:
      </p>
      <MathExpression
        block
        expr="\frac{\partial g}{\partial \gamma_e} \;=\; q_e(e^\gamma) - p_e."
      />
      <p>
        A stationary point (<MathExpression expr="\nabla g(\gamma^*) = 0" />) is
        therefore an exact marginal match <MathExpression expr="q_e(\lambda^*) = p_e" />.
        Second, <MathExpression expr="g(\gamma)" /> is <strong>convex</strong>, so any
        stationary point is a global minimum. Just as shifting all voltages by a
        constant left currents unchanged in chapter 08, shifting all
        <MathExpression expr="\gamma_e" /> by a constant multiplies every tree's weight
        by the same factor and leaves <MathExpression expr="\mu(T)" /> unchanged, so we
        keep <MathExpression expr="\gamma" /> centred at mean zero.
      </p>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand why <MathExpression expr="g(\gamma)" /> is convex (the Hessian is a covariance matrix)
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            Let <MathExpression expr="X_e = \mathbf{1}_{e \in T}" /> be the 0/1
            indicator that edge <MathExpression expr="e" /> appears in a random tree
            <MathExpression expr="T \sim \mu_\lambda" />. We already know
            <MathExpression expr="\partial g / \partial \gamma_e = \mathbb{E}[X_e] - p_e" />.
          </p>
          <p>
            Differentiating <MathExpression expr="\mathbb{E}[X_e] = \frac{1}{Z}\sum_{T \ni e} \exp(\sum_k \gamma_k X_k)" />
            with respect to <MathExpression expr="\gamma_f" /> via the quotient rule
            gives the <MathExpression expr="(e, f)" /> entry of the Hessian:
          </p>
          <MathExpression
            block
            expr="\frac{\partial^2 g}{\partial \gamma_e \, \partial \gamma_f} \;=\; \mathbb{E}[X_e X_f] - \mathbb{E}[X_e]\,\mathbb{E}[X_f] \;=\; \operatorname{Cov}(X_e, X_f)."
          />
          <p>
            For any vector <MathExpression expr="v \in \mathbb{R}^{E_+}" />,
            <MathExpression expr="v^\top \operatorname{Cov}(X)\, v = \operatorname{Var}(v^\top X) \ge 0" />.
            Thus the Hessian is positive semidefinite everywhere, proving that
            <MathExpression expr="g(\gamma)" /> is convex. And because
            <MathExpression expr="p" /> lies in the relative interior of
            <MathExpression expr="\mathcal{P}_{\mathrm{ST}}(G_+)" />,
            <MathExpression expr="g(\gamma)" /> attains its global minimum at a finite
            zero-mean vector <MathExpression expr="\gamma^*" />, where the exact
            identity <MathExpression expr="g(\gamma^*) = H(\mu^*)" /> holds.
          </p>
        </div>
      </details>

      <p>
        Compare two iterative fitting algorithms below on our eight-city ATSP
        shadow <MathExpression expr="p = (1 - 1/n)z" /> (or a skewed 2x4 grid):
        <strong>log-gradient descent</strong>
        (<MathExpression expr="\gamma_e \leftarrow \gamma_e - \eta (q_e - p_e)" />) and
        <strong>multiplicative odds-ratio scaling</strong>
        (<MathExpression expr="\lambda_e \leftarrow \lambda_e \cdot \big(\frac{p_e(1-q_e)}{q_e(1-p_e)}\big)^\alpha" />).
        Adjust the step size and initial seed to see how step size governs stability
        while both methods converge numerically to the same unique optimum.
      </p>
    </div>

    <MarginalFittingDemo />

    <div class="chapter-prose mt-10">
      <p>
        We can now fit conductances <MathExpression expr="\lambda^*" /> so that every
        individual edge appears in a Wilson-sampled spanning tree with probability
        <MathExpression expr="\Pr[e \in T] = p_e = (1 - 1/n)z_e" />. By linearity of
        expectation, every cut <MathExpression expr="\delta(S)" /> then has the right
        <em>average</em> number of crossings:
        <MathExpression expr="\mathbb{E}[|T \cap \delta(S)|] = (1 - 1/n)z(\delta(S))" />.
      </p>
      <p>
        Does matching individual edge probabilities through maximum entropy
        automatically keep every cut close to its expectation? Not for arbitrary
        maximum-entropy distributions: maximising entropy in general does
        <em>not</em> guarantee negative correlation between variables. What makes
        <MathExpression expr="\lambda" />-random spanning trees extraordinary is a
        stronger structural property of electrical networks: their edge indicators
        satisfy <strong>negative dependence</strong> (we already saw its shadow in
        chapter 08, when boosting one edge lowered its parallel neighbours).
      </p>
      <p>
        Because edges compete rather than conspire across cuts, the number of tree
        edges crossing any cut concentrates sharply around its mean. Testing how far
        that concentration actually goes across all
        <MathExpression expr="2^{n-1} - 1" /> cuts is the subject of chapter 10.
      </p>
    </div>
  </motion.section>
</template>

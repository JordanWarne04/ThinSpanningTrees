<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import ChernoffExplorer from './ChernoffExplorer.vue'
import KargerAnimationFigure from './KargerAnimationFigure.vue'
import NegativeDependenceFigure from './NegativeDependenceFigure.vue'
import ThinnessSamplingDemo from './ThinnessSamplingDemo.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.03 },
  transition: { duration: 0.55 },
}))
</script>

<template>
  <motion.section
    id="concentration"
    class="chapter"
    aria-labelledby="concentration-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">10 /</span>
      <h2 id="concentration-title">A little luck, everywhere.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        We have fitted conductances <MathExpression expr="\lambda^*" /> so that every
        individual edge <MathExpression expr="e" /> appears in our random spanning tree
        <MathExpression expr="T" /> with probability
        <MathExpression expr="p_e = (1 - 1/n)z_e" />. By linearity of expectation,
        every cut <MathExpression expr="\delta(S)" /> is crossed the right number of
        times <em>on average</em>:
      </p>
      <MathExpression
        block
        expr="\mu_S \;:=\; \mathbb{E}\big[\,|T \cap \delta(S)|\,\big] \;=\; \left(1 - \frac{1}{n}\right) z\big(\delta(S)\big)."
      />
      <p>
        Thinness, however, is not a statement about averages. We need a
        <em>single</em> sampled tree <MathExpression expr="T" /> to avoid overloading
        <strong>every one</strong> of the <MathExpression expr="2^{n-1} - 1" /> cuts at
        once, while also staying cheap in total cost. Four ingredients make this
        possible: edge contraction, negative dependence, Karger's cut-counting theorem,
        and Markov's inequality.
      </p>

      <p>
        <strong>1. Why conditioning on an edge means contracting it.</strong>
        Suppose we peek inside our random spanning tree <MathExpression expr="T" /> and
        learn that one particular edge <MathExpression expr="f = \{a, b\}" /> was
        chosen. Removing <MathExpression expr="f" /> from <MathExpression expr="T" />
        and merging its endpoints <MathExpression expr="a" /> and
        <MathExpression expr="b" /> into a single vertex produces a spanning tree
        <MathExpression expr="T' = T \setminus \{f\}" /> of the contracted graph
        <MathExpression expr="G / f" />. Conversely, any spanning tree of
        <MathExpression expr="G / f" /> expands uniquely into a spanning tree of
        <MathExpression expr="G" /> containing <MathExpression expr="f" />. Moreover,
        every such tree's weight shares the common factor
        <MathExpression expr="\lambda_f" />, which cancels in the conditional
        probability:
      </p>
      <MathExpression
        block
        expr="\Pr_G[T \mid f \in T] \;=\; \frac{\lambda_f \prod_{e \in T'} \lambda_e}{\lambda_f \sum_{S' \in \mathcal{T}(G/f)} \prod_{e \in S'} \lambda_e} \;=\; \Pr_{G / f}[T']."
      />
      <p>
        Electrically, merging <MathExpression expr="a" /> and
        <MathExpression expr="b" /> is identical to lowering edge
        <MathExpression expr="f" />'s resistance <MathExpression expr="r_f" /> all the
        way to <MathExpression expr="0" /> (a short circuit). By
        <strong>Rayleigh's monotonicity principle</strong>, lowering the resistance of
        any wire can only make current flow easier everywhere else in the network, so
        it can only <em>decrease</em> the effective resistance of every other edge
        <MathExpression expr="e \ne f" />:
      </p>
      <MathExpression
        block
        expr="\Pr[e \in T \mid f \in T] \;=\; \lambda_e \, R_{\mathrm{eff}}^{G / f}(e) \;\le\; \lambda_e \, R_{\mathrm{eff}}^{G}(e) \;=\; \Pr[e \in T]."
      />
      <p>
        Equivalently, for every pair of distinct edges <MathExpression expr="e \ne f" />,
        the covariance of their 0/1 inclusion indicators is non-positive:
        <MathExpression expr="\operatorname{Cov}(X_e, X_f) = \Pr[f \in T]\big(\Pr[e \in T \mid f \in T] - \Pr[e \in T]\big) \le 0" />.
      </p>

      <p>
        <strong>2. From negative covariance to cut concentration.</strong>
        Look at what non-positive covariance immediately does to the variance of the
        number of tree edges crossing a cut <MathExpression expr="\delta(S)" />:
      </p>
      <MathExpression
        block
        expr="\operatorname{Var}\!\left(\sum_{e \in \delta(S)} X_e\right) \;=\; \sum_{e \in \delta(S)} \operatorname{Var}(X_e) \;+\; \sum_{\substack{e, f \in \delta(S) \\ e \ne f}} \underbrace{\operatorname{Cov}(X_e, X_f)}_{\le \, 0} \;\le\; \sum_{e \in \delta(S)} q_e(1 - q_e)."
      />
      <p>
        The right-hand side is the exact variance of <em>independent</em> Bernoulli
        coin flips with the same edge probabilities. Drag <MathExpression expr="r_f" />
        down to <MathExpression expr="0" /> on the diamond below to watch Rayleigh's
        monotonicity happen continuously, and compare the cut's variance against
        independent coins:
      </p>
    </div>

    <NegativeDependenceFigure />

    <div class="chapter-prose mt-10">
      <p>
        One crucial subtlety: <strong>pairwise negative correlation alone is not enough
        for Chernoff bounds</strong>. Non-positive pairwise covariances bound the
        variance (giving only a polynomial Chebyshev tail), whereas ruling out
        exponentially many bad cuts requires exponentially small tail probabilities.
        What saves us is that <MathExpression expr="\lambda" />-random spanning trees
        satisfy a strictly stronger form of negative dependence: they are
        <strong>strongly Rayleigh</strong> (Borcea, Brändén, and Liggett, 2009). A
        theorem of Panconesi and Srinivasan (and Pemantle / Borcea-Brändén-Liggett)
        shows that sums of edge indicators under any strongly Rayleigh distribution
        obey the full multiplicative <strong>Chernoff bound</strong>:
      </p>
      <MathExpression
        block
        expr="\Pr\!\Big[\,|T \cap \delta(S)| \;\ge\; \alpha \, \mu_S\,\Big] \;\le\; \left(\frac{e^{\alpha - 1}}{\alpha^\alpha}\right)^{\mu_S} \;\le\; \left(\frac{e}{\alpha}\right)^{\alpha \, \mu_S} \qquad (\alpha \ge 1)."
      />
      <p>
        Explore how this tail bound behaves below. Notice that it decays
        <strong>exponentially</strong> in the expected crossings
        <MathExpression expr="\mu_S" /> and <strong>super-exponentially</strong>
        asymptotically in the overload factor <MathExpression expr="\alpha" />:
      </p>
    </div>

    <ChernoffExplorer />

    <div class="chapter-prose mt-10">
      <p>
        <strong>3. Surviving all <MathExpression expr="2^{n-1} - 1" /> cuts via Karger's contraction.</strong>
        Even with a Chernoff bound on each cut, multiplying by
        <MathExpression expr="2^n" /> in a naive union bound would wipe out our
        savings. Why does the union bound succeed? Because a graph cannot have
        exponentially many <em>small</em> cuts.
      </p>
      <p>
        To see why, imagine David Karger's random contraction algorithm: repeatedly
        pick a surviving edge uniformly at random and merge its two endpoints, deleting
        self-loops, until only two supernodes remain. The edges left between those two
        supernodes define a cut. Step through an example below:
      </p>
    </div>

    <KargerAnimationFigure />

    <div class="chapter-prose mt-10">
      <p>
        A minimum cut has the fewest edges, so it is the least likely to be hit by a
        random contraction. Tracking the survival probability step by step shows that
        any fixed minimum cut survives to the end with probability at least
        <MathExpression expr="1/\binom{n}{2} \ge 2/n^2" />, which implies there are at
        most <MathExpression expr="\binom{n}{2}" /> minimum cuts. Extending the same
        argument to larger cuts gives <strong>Karger's cut-counting theorem</strong>:
        in any weighted graph with minimum cut <MathExpression expr="c_{\min}" />
        (here <MathExpression expr="c_{\min} \ge 2" /> in the symmetrised Held-Karp
        shadow), there are at most <MathExpression expr="n^{2k}" /> cuts of weight at
        most <MathExpression expr="k \cdot c_{\min}" />.
      </p>
      <p>
        Now watch the competition between two forces as cut weight
        <MathExpression expr="k" /> increases: the number of cuts of size
        <MathExpression expr="\approx k \cdot c_{\min}" /> grows like
        <MathExpression expr="n^{2k}" />, while each individual cut's Chernoff failure
        probability shrinks like <MathExpression expr="(e/\alpha)^{\alpha k}" />. As
        soon as <MathExpression expr="(\alpha/e)^\alpha" /> outpaces
        <MathExpression expr="n^2" />, the failure probability beats the cut count on
        <em>every</em> scale <MathExpression expr="k" /> at once.
      </p>

      <div class="definition-card">
        <p class="definition-title">Asadpour, Goemans, Madry, Oveis Gharan, and Saberi (2010)</p>
        <p>
          Sample <MathExpression expr="T" /> from the maximum-entropy
          <MathExpression expr="\lambda^*" />-random spanning tree distribution matching
          <MathExpression expr="p = (1 - 1/n)z" />. With positive probability (in fact
          at least <MathExpression expr="1/2 - o(1)" />), <MathExpression expr="T" /> is
          simultaneously
        </p>
        <MathExpression
          block
          expr="O\!\left(\frac{\log n}{\log \log n}\right)\text{-thin with respect to } z \qquad \text{and} \qquad c(\vec{T}) \;\le\; 2\,\mathrm{LP}."
        />
        <p>
          Combining this with chapter 07's <MathExpression expr="(2\alpha + \beta)" />
          rounding yields an <MathExpression expr="O(\log n / \log \log n)" />-approximation
          for metric ATSP.
        </p>
      </div>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand the full calculation: log n / log log n and Markov's inequality for cheapness
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            <strong>Part A: Solving for <MathExpression expr="\alpha" />.</strong>
            Group all cuts by <MathExpression expr="z(\delta(S)) \in [2k, 2(k+1))" />
            for integers <MathExpression expr="k \ge 1" />. By Karger's theorem there
            are at most <MathExpression expr="n^{2(k+1)}" /> cuts in bucket
            <MathExpression expr="k" />, and each has expected crossings
            <MathExpression expr="\mu_S = (1 - 1/n)z(\delta(S)) \ge (1 - 1/n)\cdot 2k \ge k" />
            (for <MathExpression expr="n \ge 2" />). By the union bound and Chernoff
            bound, the probability that any cut fails is at most
          </p>
          <MathExpression
            block
            expr="\sum_{k=1}^{\infty} n^{2(k+1)} \left(\frac{e}{\alpha}\right)^{\alpha k} \;=\; n^2 \sum_{k=1}^{\infty} \left(n^2 \left(\frac{e}{\alpha}\right)^\alpha\right)^k."
          />
          <p>
            Set <MathExpression expr="r := n^2 (e / \alpha)^\alpha" />. Because of the
            leading <MathExpression expr="n^2" /> factor in front of the geometric
            series, we require <MathExpression expr="r \le \frac{1}{4 n^3}" />
            (equivalently <MathExpression expr="(\alpha / e)^\alpha \ge 4 n^5" />).
            Then for every <MathExpression expr="n \ge 2" />, the total failure
            probability across all cuts is at most
          </p>
          <MathExpression
            block
            expr="n^2 \sum_{k=1}^{\infty} r^k \;=\; \frac{n^2 r}{1 - r} \;\le\; \frac{1/(4n)}{1 - 1/(4n^3)} \;<\; \frac{1}{2n} \;=\; o(1)."
          />
          <p>
            Taking natural logarithms of
            <MathExpression expr="(\alpha / e)^\alpha \ge 4 n^5" /> gives
          </p>
          <MathExpression
            block
            expr="\alpha (\ln \alpha - 1) \;\ge\; 5 \ln n + \ln 4."
          />
          <p>
            Choose <MathExpression expr="\alpha = \frac{C \ln n}{\ln \ln n}" /> for any
            constant <MathExpression expr="C > 5" />. Taking the logarithm of
            <MathExpression expr="\alpha" /> gives
          </p>
          <MathExpression
            block
            expr="\ln \alpha \;=\; \ln \ln n - \ln \ln \ln n + \ln C."
          />
          <p>
            Multiplying by <MathExpression expr="\alpha" />, the leading term is
          </p>
          <MathExpression
            block
            expr="\alpha (\ln \alpha - 1) \;=\; C \ln n \cdot \left(1 - \frac{\ln \ln \ln n + 1 - \ln C}{\ln \ln n}\right),"
          />
          <p>
            Since <MathExpression expr="C > 5" /> and the bracketed factor approaches
            <MathExpression expr="1" /> as <MathExpression expr="n \to \infty" />, this
            asymptotic choice satisfies
            <MathExpression expr="\alpha(\ln \alpha - 1) \ge 5 \ln n + \ln 4" /> for
            all sufficiently large <MathExpression expr="n" />. Hence
            <MathExpression expr="\alpha = O(\log n / \log \log n)" /> suffices.
          </p>
          <p>
            <strong>Part B: Expected oriented tree cost and Markov's inequality.</strong>
            Orienting each edge <MathExpression expr="e = \{u, v\} \in T" /> in its
            cheaper direction costs
            <MathExpression expr="c_{\min}(e) = \min(c(u, v), c(v, u))" />. Since
            <MathExpression expr="\Pr[e \in T] = p_e = (1 - 1/n)(x^*_{uv} + x^*_{vu})" />,
            linearity of expectation gives
          </p>
          <MathExpression
            block
            expr="\mathbb{E}\big[c(\vec{T})\big] \;=\; \sum_{e \in E_+} p_e \, c_{\min}(e) \;\le\; \left(1 - \frac{1}{n}\right) \sum_{u \ne v} c(u, v)\, x^*_{uv} \;=\; \left(1 - \frac{1}{n}\right)\mathrm{LP} \;<\; \mathrm{LP}."
          />
          <p>
            Since <MathExpression expr="c(\vec{T}) \ge 0" />,
            <strong>Markov's inequality</strong> bounds the chance of drawing an
            expensive tree:
          </p>
          <MathExpression
            block
            expr="\Pr\!\big[\,c(\vec{T}) \ge 2\,\mathrm{LP}\,\big] \;\le\; \frac{\mathbb{E}[c(\vec{T})]}{2\,\mathrm{LP}} \;<\; \frac{1}{2}."
          />
          <p>
            By a final union bound over the two bad events (failing thinness, with
            probability <MathExpression expr="o(1)" />, or costing at least
            <MathExpression expr="2\,\mathrm{LP}" />, with probability
            <MathExpression expr="< 1/2" />), a single sampled tree is simultaneously
            <MathExpression expr="O(\log n / \log \log n)" />-thin and has
            <MathExpression expr="\beta \le 2" /> with probability at least
            <MathExpression expr="1/2 - o(1) > 0" />. Repeating the sampling
            independently <MathExpression expr="t" /> times and keeping the shortest
            resulting ATSP tour boosts the success probability to
            <MathExpression expr="1 - (1/2 + o(1))^t" />, turning existence into a
            high-probability polynomial-time randomised algorithm.
          </p>
        </div>
      </details>

      <p>
        Put this probabilistic pipeline to the test below across three graph families,
        comparing maximum-entropy sampling against uniform spanning trees, random MSTs,
        a deterministic greedy tree, and a BFS tree, and inspect how all 127 cuts
        behave as a function of their cut weight:
      </p>
    </div>

    <ThinnessSamplingDemo />

    <div class="chapter-prose mt-10">
      <p>
        Our probabilistic analysis has delivered an
        <MathExpression expr="O(\log n / \log \log n)" /> guarantee: a major leap past
        the thirty-year <MathExpression expr="O(\log n)" /> barrier, yet still growing
        with <MathExpression expr="n" />.
      </p>
      <p>
        It is important to separate two different questions here. First, this chapter's
        union bound over Karger's cut buckets is an <em>upper bound</em> on thinness; it
        does not by itself prove that the <MathExpression expr="\log n / \log \log n" />
        factor is tight. Second, there is a deeper structural question about electrical
        methods themselves: effective resistance captures a <em>spectral</em> notion of
        thinness (comparing Laplacians in the quadratic-form order), which is strictly
        stronger than combinatorial thinness across cuts. Where do spectral methods
        based on effective resistance hit a genuine wall, and what happens on graphs
        designed to expose that gap? That is the subject of chapter 11: where
        electricity falls short.
      </p>
    </div>
  </motion.section>
</template>

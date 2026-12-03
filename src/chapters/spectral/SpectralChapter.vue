<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import LadderCutCasesFigure from './LadderCutCasesFigure.vue'
import LadderInspector from './LadderInspector.vue'
import LadderScalingChart from './LadderScalingChart.vue'
import SpectralComparisonDemo from './SpectralComparisonDemo.vue'
import SpreadingTradeoffFigure from './SpreadingTradeoffFigure.vue'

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
    id="spectral"
    class="chapter"
    aria-labelledby="spectral-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">11 /</span>
      <h2 id="spectral-title">Where electricity falls short.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        Electricity carried us a long way: effective resistance gave us exact
        spanning-tree probabilities, maximum entropy matched the scaled Held-Karp
        shadow, and strong negative dependence delivered an
        <MathExpression expr="O(\log n / \log \log n)" /> approximation for metric
        ATSP. Now we examine a central question: <strong>can spectral thinness serve as
        a universal certificate for constant combinatorial thinness?</strong>
      </p>

      <p>
        Return to the fence picture from chapter 06. Drawing a fence around a subset
        <MathExpression expr="S" /> of cities assigns every city a
        <strong>binary label</strong> <MathExpression expr="x_v \in \{0, 1\}" />:
        <MathExpression expr="x_v = 1" /> inside the fence, and
        <MathExpression expr="x_v = 0" /> outside it. An edge
        <MathExpression expr="e = \{u, v\}" /> crosses the fence if and only if
        <MathExpression expr="(x_u - x_v)^2 = 1" />; otherwise
        <MathExpression expr="(x_u - x_v)^2 = 0" />. Combinatorial thinness tests
        <em>every binary fence</em>.
      </p>
      <p>
        What happens if we replace those sharp 0/1 fences with arbitrary
        <strong>real-valued voltage landscapes</strong>
        <MathExpression expr="x \in \mathbb{R}^n" />? Recall Ohm's law from chapter
        08: an edge <MathExpression expr="e = \{u, v\}" /> of conductance
        <MathExpression expr="z_e" /> with voltage drop
        <MathExpression expr="x_u - x_v" /> carries current
        <MathExpression expr="I_e = z_e (x_u - x_v)" />. The
        <strong>electrical power</strong> dissipated in that edge is current times
        voltage drop:
      </p>
      <MathExpression
        block
        expr="P_e \;=\; I_e \cdot (x_u - x_v) \;=\; z_e (x_u - x_v)^2."
      />
      <p>
        Summing over every edge of the graph gives the total dissipated power of the
        voltage landscape <MathExpression expr="x" />. Comparing with the outer-product
        Laplacian <MathExpression expr="L_z = \sum_e z_e (\chi_u - \chi_v)(\chi_u - \chi_v)^\top" />
        from chapter 08 shows that the quadratic form
        <MathExpression expr="x^\top L_z x" /> is literally total electrical power:
      </p>
      <MathExpression
        block
        expr="x^\top L_z x \;=\; \sum_{e=\{u,v\}} z_e (x_u - x_v)^2, \qquad x^\top L_T x \;=\; \sum_{e=\{u,v\} \in T} (x_u - x_v)^2."
      />
      <p>
        When <MathExpression expr="x = \mathbf{1}_S \in \{0, 1\}^n" /> is a binary
        fence, <MathExpression expr="x^\top L_T x = |T \cap \delta(S)|" /> and
        <MathExpression expr="x^\top L_z x = z(\delta(S))" />, recovering the exact cut
        ratio from chapter 06. Allowing <em>any</em> non-constant voltage vector
        <MathExpression expr="x \in \mathbb{R}^n" /> gives the electrical analogue of
        thinness: the maximum possible ratio of power dissipated in the tree to power
        dissipated in the reference network.
      </p>

      <div class="definition-card">
        <p class="definition-title">Spectral thinness</p>
        <p>
          The <strong>spectral thinness</strong> of a spanning tree
          <MathExpression expr="T" /> with respect to <MathExpression expr="z" /> is
          the maximum energy ratio over all non-constant voltage landscapes:
        </p>
        <MathExpression
          block
          expr="\alpha_{\mathrm{spec}}(T, z) \;:=\; \max_{x \in \mathbb{R}^n \setminus \operatorname{span}(\mathbf{1})} \frac{x^\top L_T x}{x^\top L_z x}."
        />
        <p>
          In matrix notation, <MathExpression expr="\alpha_{\mathrm{spec}}(T, z) \le \alpha" />
          is written as the positive semidefinite inequality
          <MathExpression expr="L_T \preceq \alpha L_z" /> (meaning
          <MathExpression expr="\alpha L_z - L_T" /> has no negative eigenvalues), and
          equals the largest generalised eigenvalue
          <MathExpression expr="\lambda_{\max}(L_z^{+/2} L_T L_z^{+/2})" />. Because
          binary vectors are a subset of <MathExpression expr="\mathbb{R}^n" />,
          spectral thinness always upper-bounds combinatorial thinness:
          <MathExpression expr="\alpha_{\mathrm{comb}}(T, z) \le \alpha_{\mathrm{spec}}(T, z)" />.
        </p>
      </div>

      <p>
        Spectral thinness is appealing because powerful spectral theorems (such as
        Marcus, Spielman, and Srivastava; Anari and Oveis Gharan, 2015) guarantee
        spectrally thin trees whenever every edge has small effective resistance. Yet a
        direct physical power calculation reveals a universal floor for spectral
        thinness:
      </p>
      <ol class="flex flex-col gap-2 pl-5 text-[15px] leading-7 text-muted-foreground list-decimal">
        <li>
          Pick any edge <MathExpression expr="e = \{u, v\} \in T" /> of the spanning
          tree. Inject <MathExpression expr="+1" /> unit of current at
          <MathExpression expr="u" /> and extract <MathExpression expr="-1" /> at
          <MathExpression expr="v" /> in the reference network
          <MathExpression expr="z" />.
        </li>
        <li>
          By definition of effective resistance, the resulting voltage vector
          <MathExpression expr="x" /> produces a voltage difference
          <MathExpression expr="x_u - x_v = R_{\mathrm{eff}}^z(e)" /> between
          <MathExpression expr="u" /> and <MathExpression expr="v" />.
        </li>
        <li>
          The total power dissipated in the reference graph is current times terminal
          voltage drop:
          <MathExpression expr="x^\top L_z x = 1 \cdot R_{\mathrm{eff}}^z(e) = R_{\mathrm{eff}}^z(e)" />.
        </li>
        <li>
          Meanwhile, in the unit-conductance tree <MathExpression expr="T" />, that
          single edge <MathExpression expr="e" /> alone dissipates power
          <MathExpression expr="1 \cdot (x_u - x_v)^2 = (R_{\mathrm{eff}}^z(e))^2" />,
          so <MathExpression expr="x^\top L_T x \ge (R_{\mathrm{eff}}^z(e))^2" />.
        </li>
      </ol>
      <p>
        Dividing tree power by reference power yields the universal lower bound:
      </p>
      <MathExpression
        block
        expr="\alpha_{\mathrm{spec}}(T, z) \;\ge\; \frac{x^\top L_T x}{x^\top L_z x} \;\ge\; \frac{\big(R_{\mathrm{eff}}^z(e)\big)^2}{R_{\mathrm{eff}}^z(e)} \;=\; R_{\mathrm{eff}}^z(e) \qquad \text{for every } e \in T."
      />

      <p>
        This brings us to our centrepiece counterexample: the
        <strong>circular ladder</strong> <MathExpression expr="C_m \square K_2" /> on
        <MathExpression expr="n = 2m" /> vertices, consisting of an outer ring and an
        inner ring of <MathExpression expr="m" /> vertices connected by
        <MathExpression expr="m" /> rungs. Assign conductance
        <MathExpression expr="z_{\mathrm{rail}} = 1 - 1/m" /> to every ring edge and
        <MathExpression expr="z_{\mathrm{rung}} = 2/m" /> to every rung.
      </p>
      <p>
        Notice the key trick of this construction. As <MathExpression expr="m" /> grows,
        each individual rung gets weaker (<MathExpression expr="2/m \to 0" />), yet
        there are <MathExpression expr="m" /> rungs in total, so the
        <strong>total rung conductance</strong> crossing between the outer and inner
        rings remains constant:
        <MathExpression expr="m \cdot (2/m) = 2" />. Every vertex has weighted degree
        <MathExpression expr="2(1 - 1/m) + 2/m = 2" />, and a three-case check confirms
        that every proper cut <MathExpression expr="\delta(S)" /> carries weight at
        least <MathExpression expr="2" /> (making <MathExpression expr="z" /> an exact
        valid Held-Karp solution):
      </p>
      <ul class="flex flex-col gap-1.5 pl-5 text-[15px] leading-7 text-muted-foreground list-disc">
        <li>
          <strong class="text-foreground">Neither ring is split:</strong>
          <MathExpression expr="S" /> is one full ring, so all
          <MathExpression expr="m" /> rungs cross <MathExpression expr="\delta(S)" />,
          contributing <MathExpression expr="m \cdot (2/m) = 2" />.
        </li>
        <li>
          <strong class="text-foreground">Exactly one ring is split:</strong>
          at least <MathExpression expr="2" /> rail edges of the split ring and at
          least <MathExpression expr="1" /> rung cross
          <MathExpression expr="\delta(S)" />, contributing at least
          <MathExpression expr="2(1 - 1/m) + 2/m = 2" />.
        </li>
        <li>
          <strong class="text-foreground">Both rings are split:</strong>
          at least <MathExpression expr="2" /> rail edges in each ring cross
          <MathExpression expr="\delta(S)" />, contributing at least
          <MathExpression expr="4(1 - 1/m) \ge 2" /> for all
          <MathExpression expr="m \ge 2" />.
        </li>
      </ul>
      <LadderCutCasesFigure />
      <p>
        Now inspect the simple <strong>U-tree</strong> (outer path + inner path + one
        connecting rung). Try both binary 0/1 cuts and smooth voltage landscapes below,
        adjust individual vertex voltages by hand, and click
        <strong>Find worst voltage</strong> to see the exact maximising eigenvector:
      </p>
    </div>

    <LadderInspector />

    <div class="chapter-prose mt-10">
      <p>
        Why does the U-tree stay combinatorially <MathExpression expr="O(1)" />-thin
        while its spectral thinness grows like
        <MathExpression expr="\Omega(\sqrt{n})" />?
      </p>
      <p>
        Combinatorially, any 0/1 fence <MathExpression expr="\delta(S)" /> either
        ignores the single tree rung or pays at most <MathExpression expr="1" /> extra
        crossing for it against a cut weight of at least <MathExpression expr="2" />,
        while every tree rail edge carries reference weight
        <MathExpression expr="1 - 1/m" />. This yields the proven upper bound
      </p>
      <MathExpression
        block
        expr="\alpha_{\mathrm{comb}}(T_{\mathrm{U}}, z) \;\le\; \frac{1}{1 - 1/m} + \frac{1}{2},"
      />
      <p>
        which approaches <MathExpression expr="3/2 = 1.5" /> <strong>from above</strong>
        as <MathExpression expr="m \to \infty" /> (for instance,
        <MathExpression expr="1.83" /> at <MathExpression expr="m = 4" /> and
        <MathExpression expr="1.56" /> at <MathExpression expr="m = 16" />).
      </p>
      <p>
        Spectrally, however, <em>every</em> spanning tree must use at least one rung to
        connect the two rings, so its spectral thinness is at least
        <MathExpression expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}})" />. Why does
        <MathExpression expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}})" /> grow like
        <MathExpression expr="\sqrt{m}" />? As an intuitive heuristic, imagine current
        injected at one end of a rung spreading a distance
        <MathExpression expr="L" /> along the rails to cross through
        <MathExpression expr="2L + 1" /> parallel rungs. Travelling
        <MathExpression expr="L" /> rail steps costs series resistance proportional to
        <MathExpression expr="L" />, while sharing <MathExpression expr="2L + 1" />
        rungs of conductance <MathExpression expr="2/m" /> costs parallel resistance
        proportional to <MathExpression expr="m / L" />. Balancing
        <MathExpression expr="L \approx m / L" /> gives
        <MathExpression expr="L^* = \Theta(\sqrt{m})" /> and total resistance
        <MathExpression expr="\Theta(\sqrt{m})" />. Explore that trade-off below:
      </p>
    </div>

    <SpreadingTradeoffFigure />
    <LadderScalingChart />

    <div class="chapter-prose mt-10">
      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand the rigorous proof via Fourier eigenvalues of the circular ladder
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            The spreading-distance model above is intuition; we now prove
            <MathExpression expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}}) \sim \frac{1}{2}\sqrt{m} = \frac{\sqrt{n}}{2\sqrt{2}}" />
            rigorously by diagonalising <MathExpression expr="L_z" />.
          </p>
          <p>
            The circular ladder <MathExpression expr="C_m \square K_2" /> is the
            Cartesian product of an <MathExpression expr="m" />-cycle and a single
            edge, so its Laplacian decomposes as a Kronecker sum:
          </p>
          <MathExpression
            block
            expr="L_z \;=\; \left(1 - \frac{1}{m}\right)(L_{C_m} \otimes I_2) \;+\; \frac{2}{m}(I_m \otimes L_{K_2})."
          />
          <p>
            The orthonormal eigenvectors of <MathExpression expr="L_{C_m}" /> are the
            Fourier modes
            <MathExpression expr="f_k(j) = \frac{1}{\sqrt{m}} e^{2\pi i k j / m}" />
            with eigenvalues
            <MathExpression expr="4\sin^2(\pi k / m)" /> for
            <MathExpression expr="k = 0, \dots, m - 1" />, and those of
            <MathExpression expr="L_{K_2}" /> are
            <MathExpression expr="u_+ = \frac{1}{\sqrt{2}}(1, 1)^\top" /> (eigenvalue
            <MathExpression expr="0" />) and
            <MathExpression expr="u_- = \frac{1}{\sqrt{2}}(1, -1)^\top" /> (eigenvalue
            <MathExpression expr="2" />).
          </p>
          <p>
            For a rung <MathExpression expr="e_{\mathrm{rung}} = \{0, m\}" />, the
            indicator vector <MathExpression expr="\chi_0 - \chi_m = \sqrt{2}(e_0 \otimes u_-)" />
            lies entirely in the antisymmetric subspace spanned by
            <MathExpression expr="\{f_k \otimes u_-\}_{k=0}^{m-1}" />, where each
            eigenvalue is
          </p>
          <MathExpression
            block
            expr="\mu_k^- \;=\; 4\left(1 - \frac{1}{m}\right)\sin^2\!\left(\frac{\pi k}{m}\right) + \frac{4}{m}, \qquad \big|\langle \chi_0 - \chi_m,\, f_k \otimes u_- \rangle\big|^2 \;=\; \frac{2}{m}."
          />
          <p>
            Expanding <MathExpression expr="(\chi_0 - \chi_m)^\top L_z^+ (\chi_0 - \chi_m)" />
            in this eigenbasis gives the exact closed-form identity
          </p>
          <MathExpression
            block
            expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}}) \;=\; \sum_{k=0}^{m-1} \frac{2/m}{\mu_k^-} \;=\; \frac{1}{2m} \sum_{k=0}^{m-1} \frac{1}{\left(1 - \frac{1}{m}\right)\sin^2\!\left(\frac{\pi k}{m}\right) + \frac{1}{m}}."
          />
          <p>
            Substituting <MathExpression expr="\theta = \pi k / m" /> (with
            <MathExpression expr="d\theta = \pi / m" />) and then
            <MathExpression expr="u = \sqrt{m}\,\theta" /> around the peak near
            <MathExpression expr="\theta = 0" /> (where
            <MathExpression expr="\sin\theta \approx \theta" />) yields the exact
            asymptotic limit:
          </p>
          <MathExpression
            block
            expr="R_{\mathrm{eff}}^z(e_{\mathrm{rung}}) \;\sim\; \frac{1}{2\pi} \int_{-\pi/2}^{\pi/2} \frac{d\theta}{\theta^2 + 1/m} \;\sim\; \frac{\sqrt{m}}{2\pi} \int_{-\infty}^{\infty} \frac{du}{u^2 + 1} \;=\; \frac{\sqrt{m}}{2} \;=\; \frac{\sqrt{n}}{2\sqrt{2}}."
          />
          <p>
            Because every spanning tree <MathExpression expr="T" /> of
            <MathExpression expr="C_m \square K_2" /> must contain at least one rung,
            every spanning tree satisfies
            <MathExpression expr="\alpha_{\mathrm{spec}}(T, z) \ge R_{\mathrm{eff}}^z(e_{\mathrm{rung}}) = \Omega(\sqrt{n})" />,
            whereas the U-tree satisfies
            <MathExpression expr="\alpha_{\mathrm{comb}}(T_{\mathrm{U}}, z) \le \frac{1}{1 - 1/m} + \frac{1}{2} = O(1)" />.
          </p>
        </div>
      </details>

      <p>
        Finally, compare combinatorial and spectral thinness side by side across all
        five tree-generation methods from chapter 10 and four graph families below:
      </p>
    </div>

    <SpectralComparisonDemo />

    <div class="chapter-prose mt-10">
      <p>
        Notice carefully what the circular ladder proves, and what it does
        <em>not</em> prove. It does <strong>not</strong> disprove every conceivable
        electrical or probabilistic approach to constant combinatorial thinness. What
        it proves rigorously is that <strong>constant spectral thinness is not a
        universally available certificate for constant combinatorial thinness</strong>:
        on a valid Held-Karp graph as elementary as a circular ladder, a combinatorially
        <MathExpression expr="O(1)" />-thin tree exists while <em>every</em> spanning
        tree has spectral thinness <MathExpression expr="\Omega(\sqrt{n})" />.
      </p>
      <p>
        With that boundary established, what happened next in the story of ATSP? How
        did researchers eventually reach a constant-factor approximation, and what
        remains open about thin spanning trees today? That brings us to the final
        chapter: beyond the trees.
      </p>
    </div>
  </motion.section>
</template>

<script setup lang="ts">
import { ArrowUp, ArrowUpRight } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed } from 'vue'
import MathExpression from '@/components/math/MathExpression.vue'
import { Button } from '@/components/ui/button'
import AtspTimelineFigure from './AtspTimelineFigure.vue'
import BackboneIllustration from './BackboneIllustration.vue'
import LaminarCostExplorer from './LaminarCostExplorer.vue'
import PerspectiveShiftFigure from './PerspectiveShiftFigure.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.03 },
  transition: { duration: 0.55 },
}))

const REFERENCES: { citation: string, label: string, url: string }[] = [
  {
    citation: 'G. Kirchhoff (1847). Über die Auflösung der Gleichungen, auf welche man bei der Untersuchung der linearen Vertheilung galvanischer Ströme geführt wird. Annalen der Physik.',
    label: 'DOI',
    url: 'https://doi.org/10.1002/andp.18471481202',
  },
  {
    citation: 'N. Christofides (1976). Worst-case analysis of a new heuristic for the travelling salesman problem. Carnegie Mellon University Technical Report.',
    label: 'Paper',
    url: 'https://apps.dtic.mil/sti/citations/ADA025602',
  },
  {
    citation: 'A. M. Frieze, G. Galbiati, and F. Maffioli (1982). On the worst-case performance of some algorithms for the asymmetric traveling salesman problem. Networks.',
    label: 'DOI',
    url: 'https://doi.org/10.1002/net.3230120103',
  },
  {
    citation: 'D. R. Karger (1993). Global min-cuts in RNC, and other ramifications of a simple min-cut algorithm. SODA.',
    label: 'ACM DL',
    url: 'https://dl.acm.org/doi/10.5555/313559.313605',
  },
  {
    citation: 'D. B. Wilson (1996). Generating random spanning trees more quickly than the cover time. STOC.',
    label: 'DOI',
    url: 'https://doi.org/10.1145/237814.237880',
  },
  {
    citation: 'L. Goddyn (2004). Some open problems on thin spanning trees and nowhere-zero flows. Banff Workshop on Graph Theory.',
    label: 'Notes',
    url: 'https://www.sfu.ca/~goddyn/Papers/thinTrees.pdf',
  },
  {
    citation: 'J. Borcea, P. Brändén, and T. M. Liggett (2009). Negative dependence and the geometry of polynomials. Journal of the AMS.',
    label: 'arXiv:0707.2340',
    url: 'https://arxiv.org/abs/0707.2340',
  },
  {
    citation: 'A. Asadpour, M. X. Goemans, A. Madry, S. Oveis Gharan, and A. Saberi (2010). An O(log n / log log n)-approximation algorithm for the asymmetric traveling salesman problem. SODA / Operations Research.',
    label: 'DOI',
    url: 'https://doi.org/10.1287/opre.2017.1603',
  },
  {
    citation: 'N. Anari and S. Oveis Gharan (2015). Effective-resistance-reducing flows, spectrally thin trees, and asymmetric TSP. FOCS.',
    label: 'arXiv:1410.7859',
    url: 'https://arxiv.org/abs/1410.7859',
  },
  {
    citation: 'O. Svensson, J. Tarnawski, and L. A. Végh (2018). A constant-factor approximation algorithm for the asymmetric traveling salesman problem. STOC / JACM.',
    label: 'arXiv:1708.04215',
    url: 'https://arxiv.org/abs/1708.04215',
  },
  {
    citation: 'V. Traub and J. Vygen (2020). An improved approximation algorithm for ATSP. STOC / SIAM Journal on Computing.',
    label: 'arXiv:1912.00670',
    url: 'https://arxiv.org/abs/1912.00670',
  },
  {
    citation: 'T. Kathuria (2026). A walk from free probability to matrix discrepancy III: higher rank Kadison-Singer and spectrally thin trees.',
    label: 'arXiv:2609.21279',
    url: 'https://arxiv.org/abs/2609.21279',
  },
  {
    citation: 'J. Blauth and R. Zenklusen (2026). A framework for cost-preserving rounding with applications to laminar thin trees.',
    label: 'arXiv:2611.18399',
    url: 'https://arxiv.org/abs/2611.18399',
  },
  {
    citation: 'N. Klein, N. Olver, and Z. S. Yeoh (2026). Removing spanning trees better than Nash-Williams.',
    label: 'arXiv:2612.02321',
    url: 'https://arxiv.org/abs/2612.02321',
  },
]
</script>

<template>
  <motion.section
    id="conclusion"
    class="chapter"
    aria-labelledby="conclusion-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">12 /</span>
      <h2 id="conclusion-title">Beyond the trees.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        In chapter 11, the circular ladder showed that constant spectral thinness is
        not universally available to certify constant combinatorial thinness. For
        years, achieving a constant-factor approximation for metric ATSP seemed to
        depend on resolving the Thin Tree Conjecture.
      </p>
      <p>
        Then, in 2018, Ola Svensson, Jakub Tarnawski, and László Végh achieved the
        first polynomial-time <strong>constant-factor</strong> approximation for metric
        ATSP (originally <MathExpression expr="506" />, later refined to
        <MathExpression expr="22 + \varepsilon" /> by Vera Traub and Jens Vygen). Their
        breakthrough did not come from finding a thinner spanning tree. Instead, it
        came from <strong>changing the intermediate problem altogether</strong>:
        replacing a single globally thin spanning tree with a hierarchy of nested
        clusters and locally balanced subtours.
      </p>
      <PerspectiveShiftFigure />

      <p>
        <strong>1. Laminar families and the Held-Karp dual.</strong>
        In chapters 04 through 11, we only ever looked at the <em>primal</em> Held-Karp
        LP solution <MathExpression expr="x^*" />. The Held-Karp LP also has a
        <strong>dual</strong>: non-negative multipliers
        <MathExpression expr="y_S \ge 0" /> attached to the cut constraints
        <MathExpression expr="\delta(S)" />. Standard uncrossing arguments from
        combinatorial optimisation show that there is always an optimal dual solution
        whose active sets (<MathExpression expr="y_S > 0" />) form a
        <strong>laminar family</strong> <MathExpression expr="\mathcal{L}" />: no two
        sets in <MathExpression expr="\mathcal{L}" /> cross. Every pair is either
        disjoint or nested inside one another.
      </p>
      <p>
        Using complementary slackness and a careful reduction, Svensson, Tarnawski,
        and Végh reduce general metric ATSP to <strong>laminarly weighted
        instances</strong>: instances whose arc costs are governed directly by the dual
        weights <MathExpression expr="y_S" /> of the laminar boundaries an arc crosses.
        Explore crossing versus laminar families and inspect how boundary crossings add
        up to an arc's laminar cost below:
      </p>
    </div>

    <LaminarCostExplorer />

    <div class="chapter-prose mt-10">
      <p>
        <strong>2. Vertebrate pairs and the backbone subtour.</strong>
        Why is a laminarly weighted instance easier to attack? Because the nested
        clusters <MathExpression expr="\mathcal{L}" /> form a clean tree-like
        hierarchy. By further contracting tight clusters and reducing to structured
        instances called <strong>vertebrate pairs</strong>, the algorithm obtains a
        single cheap closed walk <MathExpression expr="B" /> called the
        <strong>backbone</strong>.
      </p>
      <p>
        Notice how the backbone differs from a spanning tree. A spanning tree visits
        every vertex, but has unbalanced degrees and no guarantee of being thin across
        cuts. The backbone <MathExpression expr="B" /> is already a
        <em>degree-balanced subtour</em> that crosses every non-singleton laminar set
        <MathExpression expr="S \in \mathcal{L}" />, giving global connectivity across
        the entire cluster hierarchy, while <strong>not</strong> necessarily visiting
        every individual vertex.
      </p>
      <p>
        <strong>3. Subtour Partition Cover and local connectivity.</strong>
        What remains is to visit the vertices missed by the backbone without blowing up
        the cost. Instead of solving one global circulation over an unbalanced tree,
        the algorithm repeatedly solves a weaker intermediate problem called
        <strong>Subtour Partition Cover</strong>: partition the vertices
        <em>outside the backbone</em> into <strong>strongly connected</strong> sets, and
        find a cheap collection of degree-balanced subtours (a circulation) that crosses
        the boundary of every set in that partition. Crucially, a Subtour Partition
        Cover need <em>not</em> be globally connected, nor immediately attached to the
        backbone. An additional controlled merging procedure then iteratively combines
        disconnected local components using the laminar hierarchy and backbone until a
        single connected Eulerian multigraph emerges, which shortcuts into an ATSP tour.
        The conceptual lesson is striking: solving a weaker local-connectivity problem
        sufficiently well can yield a global constant-factor approximation.
      </p>
    </div>

    <BackboneIllustration />

    <div class="chapter-prose mt-10">
      <p>
        Compare this directly with chapter 07's thin-tree circulation rounding:
      </p>
      <ul class="flex flex-col gap-2.5 pl-5 text-[15px] leading-7 text-muted-foreground list-disc">
        <li>
          <strong class="text-foreground">Thin-tree rounding (2010):</strong> starts
          with global vertex connectivity (a spanning tree touching every city), which
          breaks degree balance everywhere, and then pays a global circulation bill
          bounded by <MathExpression expr="(2\alpha + \beta)\,\mathrm{LP}" />.
        </li>
        <li>
          <strong class="text-foreground">Local-connectivity rounding (2018):</strong>
          maintains degree balance from the start (subtours, not trees), uses the
          Held-Karp dual's laminar hierarchy to isolate global connectivity in a
          backbone, and pays for local connectivity in a controlled, constant-factor
          budget.
        </li>
      </ul>
      <p>
        The illustrations above capture the conceptual architecture; the full 2018
        algorithm involves an intricate multi-stage reduction (reducing general ATSP
        to laminarly weighted instances, then to irreducible instances and vertebrate
        pairs, plus a potential-function local-connectivity argument) that guarantees a
        rigorous constant-factor approximation.
      </p>
    </div>

    <AtspTimelineFigure />

    <div class="chapter-prose mt-10">
      <div class="rounded-lg border bg-secondary/40 p-5 text-sm">
        <p class="text-[10px] font-medium tracking-[0.18em] text-primary">GO DEEPER</p>
        <p class="mt-2 text-muted-foreground">
          For the full proof and algorithmic details behind the 2018 breakthrough:
        </p>
        <ul class="mt-3 flex flex-col gap-2 text-xs">
          <li>
            <a
              href="https://arxiv.org/abs/1708.04215"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Svensson, Tarnawski, and Végh (2018), "A Constant-Factor Approximation Algorithm for the Asymmetric Traveling Salesman Problem" (arXiv:1708.04215)
              <ArrowUpRight class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://www.ias.edu/video/csdm/2018/0123-OlaSvensson"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Ola Svensson, 2018 IAS Lecture: "A Constant-Factor Approximation Algorithm for the Asymmetric Traveling Salesman Problem"
              <ArrowUpRight class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://arxiv.org/abs/1912.00670"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Traub and Vygen (2020), "An Improved Approximation Algorithm for ATSP" (arXiv:1912.00670)
              <ArrowUpRight class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </div>

      <p>
        <strong>The research frontier (as of December 2026).</strong>
        Even after ATSP reached a constant factor via laminar decompositions, the
        combinatorial question at the heart of this article has remained one of the
        most active problems in graph theory and combinatorial optimisation:
      </p>

      <div class="definition-card">
        <p class="definition-title">Goddyn's Thin Tree Conjecture (2004) and its strong form</p>
        <p>
          <strong>Thin Tree Conjecture (Goddyn, 2004):</strong> for every
          <MathExpression expr="\varepsilon > 0" />, does there exist
          <MathExpression expr="k = k(\varepsilon)" /> such that every
          <MathExpression expr="k" />-edge-connected graph contains an
          <MathExpression expr="\varepsilon" />-thin spanning tree?
        </p>
        <p class="mt-2">
          <strong>Strong Thin Tree Conjecture:</strong> does there exist a universal
          constant <MathExpression expr="C > 0" /> such that every
          <MathExpression expr="k" />-edge-connected graph contains a
          <MathExpression expr="(C / k)" />-thin spanning tree?
        </p>
      </div>

      <p>
        As of December 2026, active research continues on both the combinatorial and
        algorithmic fronts, and it is important to distinguish <strong>recent
        preprints</strong> from <strong>independently peer-reviewed consensus</strong>.
        In September 2026, a manuscript released by OpenAI claimed a proof of the
        unweighted strong thin-tree conjecture (noted in December 2026 by
        <a
          href="https://arxiv.org/abs/2612.02321"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >Klein, Olver, and Yeoh</a>, who independently gave an elementary constructive
        proof of Pritchard's conjecture), alongside September 2026 preprints on
        higher-rank Kadison-Singer and spectrally thin trees
        (<a
          href="https://arxiv.org/abs/2609.21279"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >Kathuria, 2026</a>). Because such manuscripts are recent unrefereed preprints,
        independent verification by the broader community remains ongoing.
      </p>
      <p>
        Equally important, resolving unweighted thin-tree existence is only the first of
        three distinct questions relevant to ATSP:
      </p>
      <ol class="flex flex-col gap-2 pl-5 text-[15px] leading-7 text-muted-foreground list-decimal">
        <li>
          <strong class="text-foreground">Existence of unweighted thin trees:</strong>
          does every <MathExpression expr="k" />-edge-connected graph contain an
          <MathExpression expr="O(1/k)" />-thin spanning tree?
        </li>
        <li>
          <strong class="text-foreground">Efficient construction:</strong>
          can an <MathExpression expr="O(1/k)" />-thin spanning tree be constructed in
          polynomial time, rather than only proved to exist?
        </li>
        <li>
          <strong class="text-foreground">Cost-preserving rounding (cheap thin trees):</strong>
          given an arbitrary asymmetric cost vector <MathExpression expr="c" /> and
          Held-Karp solution <MathExpression expr="x^*" />, can one construct an
          <MathExpression expr="O(1)" />-thin spanning tree whose cost is also
          <MathExpression expr="O(\mathrm{LP})" />? Recent work by
          <a
            href="https://arxiv.org/abs/2611.18399"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >Blauth and Zenklusen (November 2026)</a> achieved cost-preserving rounding for
          <em>laminarly</em>-thin trees in polynomial time, while cost-preserving
          rounding for globally-thin trees remains an active open direction.
        </li>
      </ol>

      <details class="mt-2 rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Notation reference and computational methodology
        </summary>
        <div class="mt-4 flex flex-col gap-4 text-xs leading-relaxed text-muted-foreground">
          <div>
            <p class="font-medium text-foreground">Recurring notation</p>
            <ul class="mt-1.5 grid gap-1 sm:grid-cols-2">
              <li><MathExpression expr="c(u, v)" />: directed travel cost from <MathExpression expr="u" /> to <MathExpression expr="v" /></li>
              <li><MathExpression expr="x^*" />: optimal Held-Karp LP solution (value <MathExpression expr="\mathrm{LP}" />)</li>
              <li><MathExpression expr="z_e = x^*_{uv} + x^*_{vu}" />: symmetrised shadow weight (<MathExpression expr="\sum z_e = n" />)</li>
              <li><MathExpression expr="p = (1 - 1/n)z" />: scaled target marginals (<MathExpression expr="\sum p_e = n - 1" />)</li>
              <li><MathExpression expr="\delta(S)" />: cut of edges with one endpoint in <MathExpression expr="S" /></li>
              <li><MathExpression expr="\alpha_{\mathrm{comb}},\, \alpha_{\mathrm{spec}}" />: combinatorial and spectral thinness</li>
              <li><MathExpression expr="L_\lambda,\, L_\lambda^+" />: weighted graph Laplacian and pseudoinverse</li>
              <li><MathExpression expr="R_{\mathrm{eff}}(e),\, q_e(\lambda)" />: effective resistance and Kirchhoff probability</li>
              <li><MathExpression expr="H(\mu)" />: Shannon entropy of a distribution <MathExpression expr="\mu" /></li>
              <li><MathExpression expr="\mathcal{L},\, y_S" />: laminar family and Held-Karp dual cut weights</li>
            </ul>
          </div>
          <div>
            <p class="font-medium text-foreground">Computational methodology</p>
            <p class="mt-1">
              All numerical results in chapters 02 to 11 are evaluated using deterministic
              pseudo-random seeds (mulberry32) for reproducibility. Linear programs
              (Held-Karp LP with explicit cut enumeration for <MathExpression expr="n = 8" />,
              and uncapacitated minimum-cost circulations) are solved numerically in
              double-precision floating-point arithmetic via simplex (GLPK), with
              integrality and KCL/Foster residuals explicitly checked. Effective
              resistances, partition functions, and spectral thinness eigenvalues are
              computed via dense double-precision SVD and symmetric eigendecomposition.
              Exact optimal tours for <MathExpression expr="n \le 9" /> use branch and
              bound; exact combinatorial thinness enumerates all
              <MathExpression expr="2^{n-1} - 1" /> proper cuts.
            </p>
          </div>
        </div>
      </details>

      <details class="mt-2 rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Selected references
        </summary>
        <ol class="mt-4 flex flex-col gap-2 pl-5 text-xs leading-relaxed text-muted-foreground list-decimal">
          <li v-for="refItem in REFERENCES" :key="refItem.url">
            {{ refItem.citation }}
            <a
              :href="refItem.url"
              target="_blank"
              rel="noopener noreferrer"
              class="ml-1 inline-flex items-center gap-0.5 font-mono text-[11px] text-primary underline-offset-4 hover:underline"
            >
              [{{ refItem.label }}]
            </a>
          </li>
        </ol>
      </details>

      <div class="mt-8 flex flex-col gap-5 border-t pt-8 text-foreground">
        <p>
          We began with a tree and a salesman. Along the way, we encountered electrical
          networks, random walks, entropy, convex optimisation, concentration
          inequalities, and spectral graph theory.
        </p>
        <p>
          Each gave us a different way of understanding the same problem: how to turn
          local decisions into global guarantees.
        </p>
        <p>
          But perhaps the most important lesson came when one of these approaches
          reached its limits. The circular ladder showed that a powerful mathematical
          relaxation can demand more than the original problem requires. The
          constant-factor breakthrough showed that progress sometimes comes not from
          solving an intermediate problem more effectively, but from choosing a
          different intermediate problem altogether.
        </p>
        <p>
          Thin spanning trees remain fascinating not only because of the problems they
          help solve, but because of what they reveal about the structure of graphs,
          the mathematics of randomness, and the art of designing algorithms.
        </p>
      </div>

      <div class="mt-4 flex justify-end border-t pt-6">
        <Button as-child variant="outline" size="sm">
          <a href="#hero">
            <ArrowUp class="size-3.5" aria-hidden="true" />
            Back to top
          </a>
        </Button>
      </div>
    </div>
  </motion.section>
</template>

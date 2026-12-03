<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed, ref } from 'vue'
import type { WeightedEdge } from '@/algorithms/thinness'
import MathExpression from '@/components/math/MathExpression.vue'
import OhmKirchhoffFigure from './OhmKirchhoffFigure.vue'
import ParallelResistorsFigure from './ParallelResistorsFigure.vue'
import { RESISTANCE_PRESETS } from './presetGraphs'
import ResistanceExplorer from './ResistanceExplorer.vue'
import VoltageOffsetFigure from './VoltageOffsetFigure.vue'
import WilsonDemo from './WilsonDemo.vue'

const reducedMotion = usePreferredReducedMotion()
const sectionMotion = computed(() => ({
  initial: reducedMotion.value === 'reduce' ? false : { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  inViewOptions: { once: true, amount: 0.05 },
  transition: { duration: 0.55 },
}))

const presetId = ref(RESISTANCE_PRESETS[0]!.id)
const edges = ref<WeightedEdge[]>(RESISTANCE_PRESETS[0]!.edges.map(e => ({ ...e })))
const selectedEdgeIndex = ref(RESISTANCE_PRESETS[0]!.initialEdgeIndex)

const activePreset = computed(() =>
  RESISTANCE_PRESETS.find(p => p.id === presetId.value) ?? RESISTANCE_PRESETS[0]!)

function selectPreset(id: string): void {
  const next = RESISTANCE_PRESETS.find(p => p.id === id)
  if (!next) {
    return
  }
  presetId.value = next.id
  edges.value = next.edges.map(e => ({ ...e }))
  selectedEdgeIndex.value = next.initialEdgeIndex
}

function updateWeight(index: number, weight: number): void {
  edges.value = edges.value.map((edge, i) => (i === index ? { ...edge, weight } : edge))
}

function resetWeights(): void {
  edges.value = activePreset.value.edges.map(e => ({ ...e }))
}
</script>

<template>
  <motion.section
    id="resistance"
    class="chapter"
    aria-labelledby="resistance-title"
    v-bind="sectionMotion"
  >
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">08 /</span>
      <h2 id="resistance-title">What electricity knows.</h2>
    </div>

    <div class="chapter-prose">
      <p>
        No physics background is needed for what follows: an electrical network is just
        a graph with four simple numbers attached to it.
      </p>
      <ul class="flex flex-col gap-2 pl-5 text-[15px] leading-7 text-muted-foreground list-disc">
        <li>
          <strong class="text-foreground">Voltage (potential)</strong>
          <MathExpression expr="\phi_v" /> is a number assigned to each vertex, like an
          elevation or water pressure. Only <em>differences</em> between vertices drive
          motion.
        </li>
        <li>
          <strong class="text-foreground">Current</strong>
          <MathExpression expr="I(u \to v)" /> is the amount of flow moving along an
          edge from <MathExpression expr="u" /> to <MathExpression expr="v" /> (negative
          if flow actually goes the other way).
        </li>
        <li>
          <strong class="text-foreground">Resistance</strong>
          <MathExpression expr="r_e > 0" /> measures how much an edge opposes flow; its
          reciprocal, <strong class="text-foreground">conductance</strong>
          <MathExpression expr="\lambda_e = 1 / r_e" />, measures how easily flow passes
          through it (a larger <MathExpression expr="\lambda_e" /> is a wider pipe).
        </li>
      </ul>

      <p>
        Before writing down any equations, picture the simplest circuit possible: two
        vertices <MathExpression expr="u" /> and <MathExpression expr="v" /> connected
        by one, two, or three identical unit resistors in parallel. Push one unit of
        current into <MathExpression expr="u" /> and pull it out at
        <MathExpression expr="v" />. With a single wire, all flow is forced through it
        and the voltage drop is <MathExpression expr="1" />. Add a second parallel wire
        and the flow splits in half, cutting the voltage drop to
        <MathExpression expr="1/2" />. Add a third and it drops to
        <MathExpression expr="1/3" />.
      </p>
      <ParallelResistorsFigure />
      <p>
        That voltage drop measures <strong>redundancy in spanning trees</strong>. A
        single wire between two sides is a bridge: every spanning tree must pick it.
        When alternative paths connect the same endpoints, the graph has backup routes,
        so any one edge is needed less often.
      </p>

      <p>
        To compute these voltages and currents on any graph, we need only two rules.
        First, <strong>Ohm's law</strong> says that flow along an edge
        <MathExpression expr="e = \{u, v\}" /> equals its conductance times the voltage
        drop across it:
      </p>
      <MathExpression
        block
        expr="I(u \to v) \;=\; \lambda_e (\phi_u - \phi_v) \;=\; \frac{\phi_u - \phi_v}{r_e}."
      />
      <p>
        Second, <strong>Kirchhoff's current law</strong> says that flow is conserved at
        every vertex. If no external current enters or leaves vertex
        <MathExpression expr="u" />, the sum of currents leaving
        <MathExpression expr="u" /> must be zero:
        <MathExpression expr="\sum_{v \sim u} I(u \to v) = 0" />. You have already met
        this exact principle in chapter 07: a directed circulation balanced integer
        incoming and outgoing arcs at every city; here, the same conservation law
        balances continuous currents.
      </p>
      <OhmKirchhoffFigure />

      <p>
        Let us work through a concrete example from start to finish: a
        <strong>triangle</strong> on vertices <MathExpression expr="A, B, C" /> where
        every edge has unit resistance (<MathExpression expr="r_e = \lambda_e = 1" />).
        Inject <MathExpression expr="+1" /> unit of current at
        <MathExpression expr="A" /> and extract <MathExpression expr="-1" /> unit at
        <MathExpression expr="C" /> (with <MathExpression expr="0" /> external current
        at <MathExpression expr="B" />). Applying Ohm's law to the current conservation
        equation at each vertex gives three linear equations:
      </p>
      <MathExpression
        block
        expr="\begin{aligned}
          \text{at } A: \quad & (\phi_A - \phi_B) + (\phi_A - \phi_C) = 1
            && \Longrightarrow \quad 2\phi_A - \phi_B - \phi_C = 1, \\[3pt]
          \text{at } B: \quad & (\phi_B - \phi_A) + (\phi_B - \phi_C) = 0
            && \Longrightarrow \quad -\phi_A + 2\phi_B - \phi_C = 0, \\[3pt]
          \text{at } C: \quad & (\phi_C - \phi_A) + (\phi_C - \phi_B) = -1
            && \Longrightarrow \quad -\phi_A - \phi_B + 2\phi_C = -1.
        \end{aligned}"
      />
      <p>
        Collect these three equations into a single matrix system
        <MathExpression expr="L\phi = b" />:
      </p>
      <MathExpression
        block
        expr="\begin{pmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{pmatrix} \begin{pmatrix} \phi_A \\ \phi_B \\ \phi_C \end{pmatrix} \;=\; \begin{pmatrix} 1 \\ 0 \\ -1 \end{pmatrix}."
      />
      <p>
        The coefficient matrix that just fell out of flow conservation is the
        <strong>graph Laplacian</strong> <MathExpression expr="L" />. Its diagonal
        entries count the total conductance incident to each vertex, and its
        off-diagonal entries are the negative conductances between neighbours. On a
        general graph with conductances <MathExpression expr="\lambda_e > 0" />, we can
        write the weighted Laplacian compactly as a sum of rank-one outer products, one
        per edge:
      </p>
      <MathExpression
        block
        expr="L_\lambda \;=\; \sum_{e=\{u,v\}} \lambda_e (\chi_u - \chi_v)(\chi_u - \chi_v)^\top,"
      />
      <p>
        where <MathExpression expr="\chi_u" /> is the standard basis vector with a
        <MathExpression expr="1" /> in entry <MathExpression expr="u" /> and
        <MathExpression expr="0" /> elsewhere. Multiplying out each term places
        <MathExpression expr="+\lambda_e" /> on the diagonals
        <MathExpression expr="(u,u)" /> and <MathExpression expr="(v,v)" /> and
        <MathExpression expr="-\lambda_e" /> at <MathExpression expr="(u,v)" /> and
        <MathExpression expr="(v,u)" />, reproducing the exact coefficient matrix above.
      </p>

      <p>
        There is one catch: if you try to invert <MathExpression expr="L_\lambda" />,
        you cannot. Every row sums to zero, which means
        <MathExpression expr="L_\lambda \mathbf{1} = \mathbf{0}" />: the matrix is
        <strong>singular</strong>. Physically, the reason is immediate. Adding the same
        constant <MathExpression expr="c" /> to every vertex voltage changes every
        potential to <MathExpression expr="\phi_v + c" />, yet every voltage difference
        <MathExpression expr="(\phi_u + c) - (\phi_v + c) = \phi_u - \phi_v" /> is
        unchanged, so every edge current stays identical. Try shifting the reference on
        our unit triangle below:
      </p>
    </div>

    <VoltageOffsetFigure />

    <div class="chapter-prose mt-10">
      <p>
        Because any two solutions to <MathExpression expr="L_\lambda \phi = b" /> on a
        connected graph differ only by a constant shift <MathExpression expr="c\mathbf{1}" />,
        we obtain a unique canonical voltage vector by fixing the reference so that the
        voltages average to zero (<MathExpression expr="\sum_v \phi_v = 0" />, i.e.
        orthogonal to <MathExpression expr="\mathbf{1}" />). The linear map that sends
        any balanced external current vector <MathExpression expr="b" /> (with
        <MathExpression expr="\sum_v b_v = 0" />) to this unique zero-mean voltage
        vector is the <strong>Moore-Penrose pseudoinverse</strong>
        <MathExpression expr="L_\lambda^+" />, giving
        <MathExpression expr="\phi = L_\lambda^+ b" />.
      </p>
      <p>
        We can now read off the <strong>effective resistance</strong>
        <MathExpression expr="R_{\mathrm{eff}}(u, v)" /> between any source
        <MathExpression expr="u" /> and sink <MathExpression expr="v" /> in three lines:
      </p>
      <ol class="flex flex-col gap-2 pl-5 text-[15px] leading-7 text-muted-foreground list-decimal">
        <li>
          Injecting <MathExpression expr="+1" /> at <MathExpression expr="u" /> and
          extracting <MathExpression expr="-1" /> at <MathExpression expr="v" /> gives
          the external current vector <MathExpression expr="b = \chi_u - \chi_v" />.
        </li>
        <li>
          The resulting zero-mean voltage vector is
          <MathExpression expr="\phi = L_\lambda^+ (\chi_u - \chi_v)" />.
        </li>
        <li>
          The voltage drop between <MathExpression expr="u" /> and
          <MathExpression expr="v" /> is
          <MathExpression expr="\phi_u - \phi_v = (\chi_u - \chi_v)^\top \phi" />.
        </li>
      </ol>
      <MathExpression
        block
        expr="R_{\mathrm{eff}}(u, v) \;:=\; \phi_u - \phi_v \;=\; (\chi_u - \chi_v)^\top L_\lambda^+ (\chi_u - \chi_v)."
      />
      <p>
        On our unit triangle, this gives
        <MathExpression expr="R_{\mathrm{eff}}(A, C) = 2/3" />: the direct edge
        <MathExpression expr="A \to C" /> carries <MathExpression expr="2/3" /> of the
        current while the two-step detour <MathExpression expr="A \to B \to C" />
        carries the remaining <MathExpression expr="1/3" />.
      </p>

      <p>
        Everything up to this point has been pure linear algebra on an electrical
        network: we derived how to compute <MathExpression expr="R_{\mathrm{eff}}(e)" />
        from Ohm's and Kirchhoff's laws. Why this electrical quantity also equals the
        probability that edge <MathExpression expr="e" /> appears in a random spanning
        tree is a separate, remarkable theorem proved by Gustav Kirchhoff in 1847.
      </p>

      <div class="definition-card">
        <p class="definition-title">Kirchhoff's theorem (1847): edge marginals from resistance</p>
        <p>
          Define the <strong><MathExpression expr="\lambda" />-random spanning tree</strong>
          distribution by sampling each spanning tree <MathExpression expr="T" /> with
          probability proportional to the product of its conductances:
        </p>
        <MathExpression
          block
          expr="\Pr[T] \;=\; \frac{\prod_{e \in T} \lambda_e}{\sum_{T'} \prod_{e \in T'} \lambda_e}."
        />
        <p>
          Then the probability that edge <MathExpression expr="e" /> belongs to
          <MathExpression expr="T" /> is exactly the direct current it carries when a
          unit current is pushed across its endpoints:
        </p>
        <MathExpression
          block
          expr="q_e(\lambda) \;:=\; \Pr[e \in T] \;=\; \lambda_e \, R_{\mathrm{eff}}(e) \;\in\; (0, 1]."
        />
      </div>

      <p>
        From Kirchhoff's theorem, an immediate sanity check follows without any matrix
        algebra at all. Every spanning tree <MathExpression expr="T" /> on
        <MathExpression expr="n" /> vertices contains <em>exactly</em>
        <MathExpression expr="n - 1" /> edges. By linearity of expectation,
      </p>
      <MathExpression
        block
        expr="n - 1 \;=\; \mathbb{E}\big[|T|\big] \;=\; \sum_{e \in E} \Pr[e \in T] \;=\; \sum_{e \in E} \lambda_e \, R_{\mathrm{eff}}(e)."
      />
      <p>
        This exact identity is known as <strong>Foster's theorem</strong>. On our unit
        triangle (<MathExpression expr="n = 3" />), each of the three edges has
        <MathExpression expr="\lambda_e R_{\mathrm{eff}}(e) = 2/3" />, and indeed
        <MathExpression expr="2/3 + 2/3 + 2/3 = 2 = n - 1" />.
      </p>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Expand the proof of Kirchhoff's identity (via the weighted Matrix-Tree Theorem)
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            Let <MathExpression expr="Z(\lambda) = \sum_{T} \prod_{f \in T} \lambda_f" />
            be the normalizing sum over all spanning trees. Differentiating
            <MathExpression expr="\log Z(\lambda)" /> with respect to one conductance
            <MathExpression expr="\lambda_e" /> isolates the trees that contain
            <MathExpression expr="e" />:
          </p>
          <MathExpression
            block
            expr="\lambda_e \frac{\partial}{\partial \lambda_e} \log Z(\lambda) \;=\; \frac{\sum_{T \ni e} \prod_{f \in T} \lambda_f}{Z(\lambda)} \;=\; \Pr[e \in T]."
          />
          <p>
            The <strong>weighted Matrix-Tree Theorem</strong> states that
            <MathExpression expr="Z(\lambda)" /> equals any cofactor of
            <MathExpression expr="L_\lambda" />, or equivalently
            <MathExpression expr="Z(\lambda) = \tfrac{1}{n} \det'(L_\lambda)" />, where
            <MathExpression expr="\det'(L_\lambda)" /> is the product of the
            <MathExpression expr="n - 1" /> nonzero eigenvalues of
            <MathExpression expr="L_\lambda" />.
          </p>
          <p>
            Because <MathExpression expr="L_\lambda" /> is symmetric positive
            semidefinite with fixed nullspace <MathExpression expr="\operatorname{span}(\mathbf{1})" />,
            Jacobi's derivative formula on the orthogonal complement of
            <MathExpression expr="\mathbf{1}" /> gives
          </p>
          <MathExpression
            block
            expr="\frac{\partial}{\partial \lambda_e} \log \det'(L_\lambda) \;=\; \operatorname{tr}\!\left(L_\lambda^+ \frac{\partial L_\lambda}{\partial \lambda_e}\right)."
          />
          <p>
            From the outer-product form
            <MathExpression expr="L_\lambda = \sum_f \lambda_f (\chi_a - \chi_b)(\chi_a - \chi_b)^\top" />,
            the derivative with respect to <MathExpression expr="\lambda_e" /> for
            <MathExpression expr="e = \{u, v\}" /> is simply
            <MathExpression expr="(\chi_u - \chi_v)(\chi_u - \chi_v)^\top" />. Using the
            cyclic property of the trace,
          </p>
          <MathExpression
            block
            expr="\operatorname{tr}\!\big(L_\lambda^+ (\chi_u - \chi_v)(\chi_u - \chi_v)^\top\big) \;=\; (\chi_u - \chi_v)^\top L_\lambda^+ (\chi_u - \chi_v) \;=\; R_{\mathrm{eff}}(e)."
          />
          <p>
            Multiplying by <MathExpression expr="\lambda_e" /> yields Kirchhoff's exact
            identity <MathExpression expr="\Pr[e \in T] = \lambda_e R_{\mathrm{eff}}(e)" />.
          </p>
        </div>
      </details>

      <details class="rounded-lg border bg-secondary/40 px-5 py-4 text-sm">
        <summary class="cursor-pointer font-medium text-foreground">
          Optional algebraic proof of Foster's theorem (via the trace)
        </summary>
        <div class="mt-4 flex flex-col gap-3 text-muted-foreground">
          <p>
            Foster's theorem also follows purely from linear algebra, without mentioning
            spanning trees. Summing <MathExpression expr="\lambda_e R_{\mathrm{eff}}(e)" />
            over all edges and using the cyclic property of the trace gives
          </p>
          <MathExpression
            block
            expr="\sum_{e=\{u,v\}} \lambda_e (\chi_u - \chi_v)^\top L_\lambda^+ (\chi_u - \chi_v) \;=\; \operatorname{tr}\!\left(L_\lambda^+ \sum_{e=\{u,v\}} \lambda_e (\chi_u - \chi_v)(\chi_u - \chi_v)^\top\right) \;=\; \operatorname{tr}\!\left(L_\lambda^+ L_\lambda\right)."
          />
          <p>
            Since <MathExpression expr="L_\lambda^+ L_\lambda" /> is the orthogonal
            projection onto the <MathExpression expr="(n - 1)" />-dimensional subspace
            orthogonal to <MathExpression expr="\mathbf{1}" />, its trace equals its
            rank, which is <MathExpression expr="n - 1" />.
          </p>
        </div>
      </details>

      <p>
        Notice the distinction between exact mathematics and browser computation:
        Kirchhoff's formula and Foster's sum are exact identities, whereas in the
        interactive explorer below <MathExpression expr="L_\lambda^+" /> is computed
        numerically in floating-point arithmetic (we display the numerical residuals
        alongside the exact targets). Click any edge across the four graph families to
        tune its conductance, or switch to <strong>Current flow</strong> to inspect the
        vertex potentials and directed currents directly.
      </p>
    </div>

    <ResistanceExplorer
      :preset-id="presetId"
      :points="activePreset.points"
      :edges="edges"
      :selected-edge-index="selectedEdgeIndex"
      @select-preset="selectPreset"
      @select-edge="selectedEdgeIndex = $event"
      @update-weight="updateWeight"
      @reset-weights="resetWeights"
    />

    <div class="chapter-prose mt-10">
      <p>
        Knowing the probabilities is half the battle; we also need to actually draw a
        tree from <MathExpression expr="\Pr[T] \propto \prod_{e \in T} \lambda_e" />
        without listing all exponentially many spanning trees. In 1996, David Wilson
        gave a remarkably simple algorithm that samples from this exact distribution.
      </p>
      <p>
        Pick any starting vertex as the root of the tree. Then, for each remaining
        vertex not yet in the tree, run a weighted random walk (stepping along edge
        <MathExpression expr="e" /> with probability proportional to
        <MathExpression expr="\lambda_e" />) until the walk hits the current tree.
        Whenever the walk revisits a vertex on its own trail, immediately erase the
        loop it just formed. Add the surviving loop-free path to the tree and repeat
        until every city is connected.
      </p>
      <p>
        Explore Wilson's algorithm live below on the exact graph and conductances from
        FIG. 17. Watch loop erasure happen one step at a time, or switch to
        <strong>Batch convergence</strong> to run hundreds of independent draws and
        track how the Monte Carlo error decays at the expected
        <MathExpression expr="1/\sqrt{N}" /> rate.
      </p>
    </div>

    <WilsonDemo :points="activePreset.points" :edges="edges" />

    <div class="chapter-prose mt-10">
      <p>
        We now have a clean forward map: choose conductances
        <MathExpression expr="\lambda" />, compute every edge's exact inclusion
        probability <MathExpression expr="q_e(\lambda) = \lambda_e R_{\mathrm{eff}}(e)" />
        from the Laplacian, and draw exact random spanning trees with Wilson's
        algorithm.
      </p>
      <p>
        For ATSP, we want to run this machine in reverse: start from the Held-Karp
        shadow <MathExpression expr="x^*" /> and tune <MathExpression expr="\lambda" />
        so that our random tree matches the shadow's edge weights. Immediately, though,
        Foster's theorem reveals a snag. Because every city in the Held-Karp LP has
        out-degree <MathExpression expr="1" /> and in-degree <MathExpression expr="1" />,
        the symmetrised vector <MathExpression expr="z_e = x^*_{uv} + x^*_{vu}" />
        sums to <MathExpression expr="\sum_{e \in E} z_e = n" />. Yet every spanning
        tree has only <MathExpression expr="n - 1" /> edges, so any spanning-tree
        distribution must have marginals summing to
        <MathExpression expr="\sum_{e \in E} q_e(\lambda) = n - 1" />.
      </p>
      <p>
        No conductance vector <MathExpression expr="\lambda" /> can therefore match
        <MathExpression expr="z" /> itself. To bring the total mass down from
        <MathExpression expr="n" /> to <MathExpression expr="n - 1" />, we scale the
        shadow into the spanning-tree polytope:
      </p>
      <MathExpression
        block
        expr="p \;=\; \left(1 - \frac{1}{n}\right) z, \qquad \sum_{e \in E} p_e \;=\; n - 1."
      />
      <p>
        Can we always find conductances <MathExpression expr="\lambda" /> whose
        spanning-tree marginals match <MathExpression expr="p = (1 - 1/n)z" /> across
        every edge simultaneously, and how do we compute them? Answering that inverse
        problem through maximum-entropy marginal fitting is the subject of the next
        chapter.
      </p>
    </div>
  </motion.section>
</template>

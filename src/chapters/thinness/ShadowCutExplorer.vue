<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { buildHeldKarpLp, extractArcs } from '@/algorithms/heldKarpLp'
import { generateInstance } from '@/algorithms/instance'
import { spanningTreeByWeight, symmetrizedShadow, type WeightedEdge } from '@/algorithms/thinness'
import CutExplorer from '@/components/graph/CutExplorer.vue'
import { Button } from '@/components/ui/button'
import { createSolver } from '@/lib/solver'

/** The same hedging instance the reader met in the relaxation chapter. */
const SEED = 37
const CITY_COUNT = 8

type State = 'solving' | 'done' | 'unsupported' | 'error'

const state = ref<State>('solving')
const errorMessage = ref('')
const shadowEdges = ref<WeightedEdge[] | null>(null)

const instance = generateInstance(CITY_COUNT, SEED)

const trees = computed(() => {
  if (!shadowEdges.value) {
    return []
  }
  return [
    { name: 'Hugs the shadow', edges: spanningTreeByWeight(CITY_COUNT, shadowEdges.value, 'max') },
    { name: 'Defies the shadow', edges: spanningTreeByWeight(CITY_COUNT, shadowEdges.value, 'min') },
  ]
})

type Solver = Awaited<ReturnType<typeof createSolver>>
let solver: Solver | null = null

async function solve(): Promise<void> {
  if (typeof Worker === 'undefined') {
    state.value = 'unsupported'
    return
  }
  state.value = 'solving'
  try {
    solver ??= await createSolver()
    const lp = buildHeldKarpLp(instance.cost, solver)
    const outcome = await solver.solve(lp, { msglev: solver.GLP_MSG_OFF })
    if (outcome.result.status !== solver.GLP_OPT) {
      throw new Error(`solver finished with status ${outcome.result.status}`)
    }
    shadowEdges.value = symmetrizedShadow(extractArcs(outcome.result.vars))
    state.value = 'done'
  }
  catch (error) {
    state.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

onMounted(solve)
onBeforeUnmount(() => {
  solver?.terminate()
  solver = null
})
</script>

<template>
  <CutExplorer
    v-if="state === 'done' && shadowEdges"
    figure-number="FIG. 10"
    figure-title="THIN AGAINST THE SHADOW"
    :points="instance.points"
    :edges="shadowEdges"
    :trees="trees"
    weighted
    :initial-selection="[2, 6]"
    caption="The eight cities and fractional shadow from the relaxation chapter, solved
      again in your browser just now. Edge weights are the shadow's symmetrized mass,
      x(u,v) plus x(v,u); labels mark fractional edges. One tree is grown greedily along
      the shadow's heaviest edges, the other along its lightest. Their thinness differs
      accordingly: the shadow can support a tree that follows it, and punishes one that
      does not."
  />
  <div v-else class="figure-panel">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 10</span>
      <span>THIN AGAINST THE SHADOW</span>
    </div>
    <p v-if="state === 'solving'" class="mt-5 text-sm text-muted-foreground" role="status">
      Solving the relaxation to obtain the shadow…
    </p>
    <p v-else-if="state === 'unsupported'" class="mt-5 text-sm text-muted-foreground">
      The in-browser solver needs Web Worker support, which this environment does not provide.
    </p>
    <p v-else class="mt-5 text-sm text-destructive" role="alert">
      The solver failed: {{ errorMessage }}
      <Button variant="link" class="h-auto px-1" @click="solve">Try again</Button>
    </p>
  </div>
</template>

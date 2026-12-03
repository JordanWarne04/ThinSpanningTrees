# The Art of Being Thin

A client-side educational website about thin spanning trees and their application
to the Asymmetric Travelling Salesman Problem (ATSP).

An interactive, entirely client-side scientific article covering all twelve
chapters: the ATSP definition and complexity (with an interactive runtime
visualisation), the Held-Karp LP relaxation solved live in the browser by
GLPK/WebAssembly, Christofides' algorithm on a draggable instance, thin
spanning trees with unweighted and LP-weighted cut explorers, the full
thin-tree rounding pipeline via directed circulation, effective resistance
with current flow and Wilson's spanning-tree sampler, maximum-entropy marginal
fitting, negative dependence with sampled thinness distributions, the circular
ladder separation between combinatorial and spectral thinness, and the open
Thin Tree Conjecture. The site has a sticky table of contents and a fullscreen
presentation mode.
The landing-page graph is fixed artwork, not computed algorithm output.

## Development

Use Node.js 22.22.2+ (22.x), 24.15+ (24.x), or 26+ and npm.
These minimums also cover the jsdom test environment.

```sh
npm ci
npm run dev
```

```sh
npm test             # Vitest, once
npm run test:watch   # Vitest, watch mode
npm run typecheck   # Vue + TypeScript, including tests and Vite config
npm run build       # Type checking and production build
npm run preview     # Serve the production build locally
```

## Structure

```text
src/
  algorithms/         # Pure mathematical computations (no Vue, no DOM)
    christofides.ts   # 3/2-approximation pipeline for symmetric TSP
    circulation.ts    # Thin-tree rounding: orientation, circulation LP, Eulerian walk, shortcut
    complexity.ts     # Operation counts for exact ATSP algorithms
    concentration.ts  # Edge contraction (negative dependence) and sampled thinness distributions
    exactTour.ts      # Optimal tour by branch and bound (small n)
    heldKarpLp.ts     # Held-Karp LP builder for glpk.js (explicit cuts)
    instance.ts       # Seeded random instances (asymmetric or symmetric)
    maxEntropy.ts     # Maximum-entropy spanning-tree marginal fitting
    mst.ts            # Kruskal minimum spanning tree
    random.ts         # Deterministic PRNG (mulberry32)
    resistance.ts     # Weighted Laplacian, effective resistance, Wilson's sampler
    spectral.ts       # Spectral thinness, worst-case eigenvectors, circular ladder construction
    thinness.ts       # Cut evaluation, exhaustive worst-cut search, thinness
  chapters/
    atsp/             # Chapter: problem definition, complexity, runtime chart
    circulation/      # Chapter: thin-tree rounding, Hoffman's theorem, tree comparison
    concentration/    # Chapter: negative dependence, Karger union bound, thinness distributions
    conclusion/       # Chapter: synthesis, ATSP timeline, Thin Tree Conjecture, references
    maxEntropy/       # Chapter: maximum-entropy marginal fitting on ATSP shadow
    relaxation/       # Chapter: Held-Karp LP with live in-browser solve
    resistance/       # Chapter: effective resistance and Wilson sampling
    spectral/         # Chapter: circular ladder and spectral vs. combinatorial thinness
    thinness/         # Chapter: cuts, thinness, unweighted and shadow explorers
    trees/            # Chapter: Christofides recipe on a draggable instance
  components/
    graph/            # Reusable interactive cut explorer
    landing/          # Hero section and its fixed graph illustration
    layout/           # Site header and footer
    math/             # KaTeX rendering wrapper
    ui/               # Generated shadcn-vue components
  lib/                # Shared formatting, ECharts setup, solver loader
  App.vue             # Application root: page shell and chapter order
  main.ts             # Browser entry
  style.css           # Tailwind, theme, local KaTeX styles, responsive layout
tests/                # Vitest unit and component tests, browser API stubs
public/               # Static assets
```

Keep algorithms independent of Vue and DOM APIs; chapters compose those
algorithms with visual components. There is no router, global store, backend,
database, or authentication.

## Stack and integration

- **Vue 3 + TypeScript + Vite:** single-page app with strict type checking and
  an `@/` alias to `src/`. TypeScript stays on major version 6 because the current
  `vue-tsc` release is not compatible with TypeScript 7.
- **Tailwind CSS v4 + shadcn-vue:** Vite plugin, CSS theme tokens, and generated
  Reka UI-based Button and Badge components. Add components using
  `npx shadcn-vue@latest add <component>`. Configuration is in `components.json`.
- **Lucide:** icons from `@lucide/vue`.
- **D3.js:** SVG path generation for the fixed landing-page illustration.
- **Motion for Vue + VueUse:** hero entrance and scroll-triggered chapter
  reveals (`whileInView`), respecting the operating system's reduced-motion
  preference.
- **KaTeX:** mathematical notation via `src/components/math/MathExpression.vue`,
  with locally bundled CSS and fonts. Keep `trust: false` (the default) and never
  render user input.
- **Apache ECharts:** `src/lib/echarts.ts` registers line/scatter charts, grid,
  legend, mark lines, tooltips, and the canvas renderer. Import this entry when
  adding plots; dispose instances on unmount and resize them when their
  container changes (see `src/chapters/atsp/BruteForceChart.vue`).
- **Graphology + ml-matrix:** installed with their TypeScript definitions, ready
  for browser-based graph and matrix computations.
- **glpk.js:** `src/lib/solver.ts` lazily initializes the browser/Web Worker
  implementation; chapter 04 uses it to solve the Held-Karp relaxation live
  (see `src/chapters/relaxation/LpDemo.vue`, which terminates the worker on
  unmount). Tests exercise the LP through the synchronous `glpk.js/node` build.
- **Vitest + Vue Test Utils + jsdom:** component testing, with reduced motion
  enabled in the test browser environment.

Unused scientific libraries are not eagerly loaded by the landing page. There
are no remote fonts, CDN assets, or runtime service dependencies.

## Static deployment

### Dokploy

The repository includes a multi-stage `Dockerfile`, `.dockerignore`, and `nginx.conf`
ready for Dokploy:

1. Create a new **Application** in Dokploy pointing to this Git repository.
2. Set **Build Type** to `Dockerfile` (path: `./Dockerfile`).
3. Set the container **Port** to `80` (optional healthcheck path: `/health`).
4. Attach your domain and deploy.

### Other static hosts

Run `npm run build` and publish **`dist/`** to any static host (including GitHub
Pages). Vite's relative `base: './'` supports both a domain root and a repository
subdirectory such as `/ThinSpanningTrees/`; no SPA fallback rules are required.
`npm run preview` is a local verification server, not a production backend.
Use HTTP(S), rather than opening the build using `file://`.

Future scientific modules should be imported only where needed. The GLPK browser
package embeds its worker/WASM resources; deployment policies must allow its
blob workers and WebAssembly if future chapters use it.

**Dependency licensing:** glpk.js is GPL-3.0. Review its distribution obligations
before publishing a site that bundles the solver. No project license is assigned
by this scaffold.

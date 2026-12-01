# The Art of Being Thin

A client-side educational website about thin spanning trees and their application
to the Asymmetric Travelling Salesman Problem (ATSP).

Currently a responsive landing page and project foundation only. Chapters,
interactive experiments, and mathematical algorithms are intentionally not implemented.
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
  algorithms/         # Future pure mathematical computations (empty for now)
  chapters/           # Future article chapters (empty for now)
  components/
    landing/          # Landing page and its fixed graph illustration
    ui/               # Generated shadcn-vue components
  lib/                # Shared UI utility and browser-library configuration
  App.vue             # Application root
  main.ts             # Browser entry
  style.css           # Tailwind, theme, local KaTeX styles, responsive layout
tests/                # Vitest component tests and browser API setup
public/               # Static assets
```

Keep future algorithms independent of Vue and DOM APIs; chapters compose those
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
- **Motion for Vue + VueUse:** a short entrance animation, respecting the
  operating system's reduced-motion preference. VueUse is also available for
  future scroll-based storytelling.
- **KaTeX:** installed with locally bundled CSS and fonts. When rendering future
  notation, use `katex.render` with `trust: false` (the default); do not enable
  trusted HTML for user input.
- **Apache ECharts:** `src/lib/echarts.ts` registers line/scatter charts, grid,
  tooltips, and the canvas renderer. Import this entry when adding plots;
  dispose instances on unmount and resize them when their container changes.
- **Graphology + ml-matrix:** installed with their TypeScript definitions, ready
  for browser-based graph and matrix computations.
- **glpk.js:** `src/lib/solver.ts` lazily initializes the browser/Web Worker
  implementation. Call `terminate()` on the returned solver when finished.
  Initialization failures propagate to the caller; future experiment UI must
  display them. No solver is loaded or run by the landing page.
- **Vitest + Vue Test Utils + jsdom:** component testing, with reduced motion
  enabled in the test browser environment.

Unused scientific libraries are not eagerly loaded by the landing page. There
are no remote fonts, CDN assets, or runtime service dependencies.

## Static deployment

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

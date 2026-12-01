<script setup lang="ts">
/**
 * Fixed illustration contrasting a balanced closed tour across a fence S
 * (2 out, 2 back in) against an oriented spanning tree (3 out, 0 back in).
 */
interface Node {
  x: number
  y: number
}

const INSIDE: Node[] = [
  { x: 64, y: 66 },
  { x: 92, y: 112 },
  { x: 58, y: 156 },
]

const OUTSIDE: Node[] = [
  { x: 204, y: 58 },
  { x: 224, y: 114 },
  { x: 196, y: 162 },
]

const ALL = [...INSIDE, ...OUTSIDE]
const R = 5.5

function arrowLine(from: Node, to: Node) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  return {
    x1: from.x + (dx / len) * (R + 2),
    y1: from.y + (dy / len) * (R + 2),
    x2: to.x - (dx / len) * (R + 7),
    y2: to.y - (dy / len) * (R + 7),
  }
}

/** Closed tour: 0 -> 3 (out), 3 -> 4, 4 -> 1 (in), 1 -> 5 (out), 5 -> 2 (in), 2 -> 0. */
const TOUR_ARCS: { from: number, to: number, crossing: boolean }[] = [
  { from: 0, to: 3, crossing: true },
  { from: 3, to: 4, crossing: false },
  { from: 4, to: 1, crossing: true },
  { from: 1, to: 5, crossing: true },
  { from: 5, to: 2, crossing: true },
  { from: 2, to: 0, crossing: false },
]

/** Oriented tree: 0 -> 1, 1 -> 2 inside S; 0 -> 3, 1 -> 4, 2 -> 5 all leaving S. */
const TREE_ARCS: { from: number, to: number, crossing: boolean }[] = [
  { from: 0, to: 1, crossing: false },
  { from: 1, to: 2, crossing: false },
  { from: 0, to: 3, crossing: true },
  { from: 1, to: 4, crossing: true },
  { from: 2, to: 5, crossing: true },
]
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 08</span>
      <span>CROSSING THE FENCE</span>
    </div>
    <div
      class="mt-3 grid gap-6 sm:grid-cols-2"
      role="img"
      aria-label="Two panels showing the same six cities with a dashed fence around three of them.
        Left: a closed tour crosses the fence twice going out and twice coming back in.
        Right: an oriented spanning tree sends three arrows out across the fence and none back in."
    >
      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 272 204" class="block w-full" aria-hidden="true">
          <defs>
            <marker
              id="fence-arrow-dark" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#292b28" />
            </marker>
            <marker
              id="fence-arrow-muted" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#9c9b92" />
            </marker>
          </defs>

          <ellipse
            cx="74" cy="111" rx="52" ry="74"
            fill="#b8512c" fill-opacity="0.06"
            stroke="#b8512c" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="4 4"
          />
          <text x="42" y="50" font-size="11" font-style="italic" fill="#b8512c">S</text>

          <line
            v-for="(arc, i) in TOUR_ARCS"
            :key="i"
            v-bind="arrowLine(ALL[arc.from]!, ALL[arc.to]!)"
            :stroke="arc.crossing ? '#292b28' : '#9c9b92'"
            :stroke-width="arc.crossing ? 2 : 1.5"
            :marker-end="arc.crossing ? 'url(#fence-arrow-dark)' : 'url(#fence-arrow-muted)'"
          />

          <circle
            v-for="(p, i) in ALL"
            :key="i"
            :cx="p.x" :cy="p.y" :r="R"
            :fill="i < 3 ? '#f7f6f2' : '#f7f6f2'"
            :stroke="i < 3 ? '#b8512c' : '#292b28'"
            stroke-width="1.8"
          />
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <span class="font-medium text-foreground">Closed journey:</span>
          2 arrows out, 2 back in. Every departure across the fence is matched by a return.
        </p>
      </div>

      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 272 204" class="block w-full" aria-hidden="true">
          <defs>
            <marker
              id="fence-arrow-accent" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
            </marker>
            <marker
              id="fence-arrow-muted-2" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#9c9b92" />
            </marker>
          </defs>

          <ellipse
            cx="74" cy="111" rx="52" ry="74"
            fill="#b8512c" fill-opacity="0.06"
            stroke="#b8512c" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="4 4"
          />
          <text x="42" y="50" font-size="11" font-style="italic" fill="#b8512c">S</text>

          <line
            v-for="(arc, i) in TREE_ARCS"
            :key="i"
            v-bind="arrowLine(ALL[arc.from]!, ALL[arc.to]!)"
            :stroke="arc.crossing ? '#b8512c' : '#9c9b92'"
            :stroke-width="arc.crossing ? 2.2 : 1.5"
            :marker-end="arc.crossing ? 'url(#fence-arrow-accent)' : 'url(#fence-arrow-muted-2)'"
          />

          <circle
            v-for="(p, i) in ALL"
            :key="i"
            :cx="p.x" :cy="p.y" :r="R"
            fill="#f7f6f2"
            :stroke="i < 3 ? '#b8512c' : '#292b28'"
            stroke-width="1.8"
          />
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <span class="font-medium text-primary">Oriented tree:</span>
          3 arrows out, 0 back in. Three return crossings are owed across the fence.
        </p>
      </div>
    </div>
  </figure>
</template>

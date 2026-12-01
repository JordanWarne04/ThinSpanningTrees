<script setup lang="ts">
import { line } from 'd3'

type Point = [number, number]

const vertices = {
  a: [70, 150],
  b: [160, 70],
  c: [285, 55],
  d: [405, 115],
  e: [450, 245],
  f: [385, 355],
  g: [265, 405],
  h: [140, 365],
  i: [55, 275],
  j: [185, 195],
  k: [315, 195],
  l: [265, 300],
} satisfies Record<string, Point>

type Edge = [keyof typeof vertices, keyof typeof vertices]

// Fixed artwork, not the output of a spanning-tree algorithm.
const treeEdges: Edge[] = [
  ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['a', 'i'],
  ['i', 'h'], ['h', 'g'], ['g', 'f'], ['b', 'j'], ['j', 'k'], ['k', 'l'],
]
const backgroundEdges: Edge[] = [
  ['a', 'j'], ['a', 'c'], ['a', 'h'], ['b', 'k'], ['b', 'i'],
  ['c', 'k'], ['c', 'e'], ['d', 'k'], ['d', 'f'], ['e', 'k'],
  ['e', 'l'], ['e', 'f'], ['f', 'l'], ['f', 'k'], ['g', 'l'],
  ['g', 'j'], ['h', 'l'], ['h', 'j'], ['i', 'j'], ['i', 'l'], ['j', 'l'],
]
const edgePath = line<Point>()
</script>

<template>
  <figure class="graph-figure">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 01</span>
      <span>A STUDY IN CONNECTION</span>
    </div>
    <svg
      class="graph-illustration"
      viewBox="0 0 510 460"
      role="img"
      aria-labelledby="graph-title graph-description"
    >
      <title id="graph-title">A spanning tree, drawn in terracotta</title>
      <desc id="graph-description">
        Twelve vertices connected by eleven highlighted edges, over a faint network
        of other possible connections. A fixed illustration, not an interactive simulation.
      </desc>
      <circle class="graph-orbit" cx="255" cy="230" r="204" />
      <g class="graph-background">
        <path
          v-for="[source, target] in backgroundEdges"
          :key="`${source}-${target}`"
          :d="edgePath([vertices[source], vertices[target]]) ?? undefined"
        />
      </g>
      <g class="graph-tree">
        <path
          v-for="[source, target] in treeEdges"
          :key="`${source}-${target}`"
          :d="edgePath([vertices[source], vertices[target]]) ?? undefined"
        />
      </g>
      <g class="graph-vertices">
        <circle
          v-for="([x, y], id) in vertices"
          :key="id"
          :cx="x"
          :cy="y"
          r="5.5"
        />
      </g>
      <circle class="graph-halo" cx="185" cy="195" r="14" />
    </svg>
    <figcaption class="flex items-center justify-center gap-6 text-xs text-muted-foreground">
      <span class="flex items-center gap-2"><span class="legend-line bg-primary" />A spanning tree</span>
      <span class="flex items-center gap-2"><span class="legend-line bg-border" />The underlying graph</span>
    </figcaption>
  </figure>
</template>

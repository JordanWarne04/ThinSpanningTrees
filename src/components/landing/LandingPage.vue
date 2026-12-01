<script setup lang="ts">
import { ArrowDown, ArrowUpRight, Code2, Network } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import GraphIllustration from './GraphIllustration.vue'

const reducedMotion = usePreferredReducedMotion()
const repositoryUrl = 'https://github.com/JordanWarne04/ThinSpanningTrees'
</script>

<template>
  <div class="page-shell">
    <a class="skip-link" href="#main">Skip to content</a>

    <header class="site-header">
      <a class="brand" href="./" aria-label="The Art of Being Thin home">
        <Network class="size-6 text-primary" aria-hidden="true" :stroke-width="1.5" />
        <span>THIN SPANNING TREES</span>
      </a>
      <nav aria-label="Main navigation" class="flex items-center gap-7">
        <a class="nav-link hidden sm:inline-flex" href="#project">The project</a>
        <Button as-child variant="ghost" class="h-10 gap-2 px-2">
          <a :href="repositoryUrl" target="_blank" rel="noopener noreferrer">
            <Code2 class="size-4" aria-hidden="true" />
            <span>GitHub</span>
            <ArrowUpRight class="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span class="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </nav>
    </header>

    <main id="main" tabindex="-1">
      <section class="hero" aria-labelledby="hero-title">
        <motion.div
          :initial="reducedMotion === 'reduce' ? false : { opacity: 0, y: 16 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.6 }"
          class="hero-copy"
        >
          <p class="eyebrow"><span class="eyebrow-line" />GRAPH THEORY, SEEN DIFFERENTLY</p>
          <h1 id="hero-title">
            The Art of<br />
            Being <em>Thin.</em>
          </h1>
          <p class="hero-description">
            A journey through thin spanning trees and the
            Asymmetric Travelling Salesman Problem.
          </p>
          <p class="hero-note">
            An interactive scientific article in the making.
          </p>
          <div class="mt-9 flex flex-wrap items-center gap-5">
            <Button as-child class="h-12 gap-5 rounded-md bg-foreground px-5 text-background hover:bg-foreground/85">
              <a href="#project">
                About the project
                <ArrowDown class="size-4" aria-hidden="true" />
              </a>
            </Button>
            <span class="text-xs text-muted-foreground">A little less. A lot to discover.</span>
          </div>
        </motion.div>

        <GraphIllustration />
      </section>

      <section id="project" class="project-note" aria-labelledby="project-title">
        <div class="flex items-center gap-3">
          <span class="section-number" aria-hidden="true">01 /</span>
          <h2 id="project-title">Good ideas start with a few connections.</h2>
        </div>
        <div class="project-summary">
          <Badge variant="outline" class="w-fit gap-2 rounded-full border-primary/25 px-3 py-1 text-primary">
            <span class="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Work in progress
          </Badge>
          <p>
            This is just the beginning. Visual explanations, mathematical stories,
            and browser-based experiments will follow. For now, the foundations are in place.
          </p>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <span>An exploration of graphs, structure, and possibility.</span>
      <span>Made by Leonardo Bolognese, Zakarias Hofstetter and Jordan Warne.</span>
      <span class="flex items-center gap-2">
        <span class="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        Built for curiosity. Runs in your browser.
      </span>
    </footer>
  </div>
</template>

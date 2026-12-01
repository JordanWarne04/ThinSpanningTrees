<script setup lang="ts">
import { ArrowDown } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import GraphIllustration from './GraphIllustration.vue'

const reducedMotion = usePreferredReducedMotion()
</script>

<template>
  <section id="hero" class="hero" aria-labelledby="hero-title">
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
        The article begins below with the problem itself. Visual explanations,
        mathematical stories, and browser-based experiments will grow around it.
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowDown } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { Button } from '@/components/ui/button'
import ChapterRoadmap from './ChapterRoadmap.vue'
import CharactersFigure from './CharactersFigure.vue'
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

  <section id="project" class="chapter" aria-labelledby="project-title">
    <div class="chapter-heading">
      <span class="section-number" aria-hidden="true">01 /</span>
      <h2 id="project-title">Why a tree, of all things?</h2>
    </div>
    <div class="chapter-prose">
      <p>
        A travelling salesman wants a circle: leave home, visit every city once,
        return. One of the strongest tools known for building that journey is the
        <strong>spanning tree</strong>, an object that by definition contains no
        circle. Why a tree helps with a problem about circles is the subject of
        this article.
      </p>
      <p>
        Three objects come back in every chapter, shown here on the same ten cities:
      </p>
    </div>

    <CharactersFigure />

    <div class="chapter-prose mt-10">
      <p>
        The <strong>tour</strong> is the goal, but computing it directly is hopeless
        at any realistic size. The <strong>shadow</strong>, the optimum of a linear
        relaxation, is cheap to compute, but it may split a journey into fractions
        that no traveller can follow. The <strong>tree</strong> sits in between: also
        cheap, connected to every city, and, if chosen so that it stays close to the
        shadow on every cut, it can be converted into a good tour. Trees with that
        property are called <em>thin</em>, and they are where this article is headed.
      </p>
      <ChapterRoadmap />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowUpRight, Code2, Network, Presentation } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { usePresentation } from '@/composables/presentation'

const repositoryUrl = 'https://github.com/JordanWarne04/ThinSpanningTrees'
const { enter } = usePresentation()
</script>

<template>
  <header class="site-header">
    <a class="brand" href="./" aria-label="The Art of Being Thin home">
      <Network class="size-6 text-primary" aria-hidden="true" :stroke-width="1.5" />
      <span>THIN SPANNING TREES</span>
    </a>
    <nav aria-label="Main navigation" class="flex items-center gap-4 sm:gap-7">
      <a class="nav-link hidden sm:inline-flex" href="#the-problem">The problem</a>
      <Button
        variant="ghost"
        class="h-10 gap-2 px-2"
        aria-label="Enter presentation mode"
        @click="enter"
      >
        <Presentation class="size-4" aria-hidden="true" />
        <span class="hidden sm:inline">Present</span>
      </Button>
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
</template>

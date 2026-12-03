<script setup lang="ts">
import { ChevronLeft, ChevronRight, TableOfContents, X } from '@lucide/vue'
import { onKeyStroke, useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import { computed, ref } from 'vue'
import AtspChapter from '@/chapters/atsp/AtspChapter.vue'
import CirculationChapter from '@/chapters/circulation/CirculationChapter.vue'
import ConcentrationChapter from '@/chapters/concentration/ConcentrationChapter.vue'
import ConclusionChapter from '@/chapters/conclusion/ConclusionChapter.vue'
import MaxEntropyChapter from '@/chapters/maxEntropy/MaxEntropyChapter.vue'
import RelaxationChapter from '@/chapters/relaxation/RelaxationChapter.vue'
import ResistanceChapter from '@/chapters/resistance/ResistanceChapter.vue'
import SpectralChapter from '@/chapters/spectral/SpectralChapter.vue'
import ThinnessChapter from '@/chapters/thinness/ThinnessChapter.vue'
import TreesChapter from '@/chapters/trees/TreesChapter.vue'
import LandingPage from '@/components/landing/LandingPage.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import TocList from '@/components/layout/TocList.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useActiveSection } from '@/composables/activeSection'
import { usePresentation } from '@/composables/presentation'
import { SECTIONS } from '@/lib/sections'

const { presenting, exit } = usePresentation()
const activeId = useActiveSection(SECTIONS.map(section => section.id))
const tocOpen = ref(false)
const reducedMotion = usePreferredReducedMotion()

const activeIndex = computed(() => {
  const index = SECTIONS.findIndex(section => section.id === activeId.value)
  return index === -1 ? 0 : index
})

function jumpToSection(index: number): void {
  const section = SECTIONS[Math.min(Math.max(index, 0), SECTIONS.length - 1)]
  if (section) {
    document.getElementById(section.id)?.scrollIntoView({
      behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth',
    })
  }
}

function isTypingTarget(event: KeyboardEvent): boolean {
  const target = event.target
  return target instanceof Element
    && target.closest('[role="slider"], input, textarea, select, [contenteditable]') !== null
}

onKeyStroke('Escape', () => {
  if (presenting.value) {
    exit()
  }
})
// Leaving fullscreen by any means (Esc, F11, browser UI) ends presentation mode.
useEventListener(document, 'fullscreenchange', () => {
  if (!document.fullscreenElement && presenting.value) {
    presenting.value = false
  }
})
onKeyStroke(['ArrowRight', 'ArrowLeft'], (event) => {
  if (!presenting.value || isTypingTarget(event)) {
    return
  }
  event.preventDefault()
  jumpToSection(activeIndex.value + (event.key === 'ArrowRight' ? 1 : -1))
})
</script>

<template>
  <div class="page-shell" :class="presenting ? 'presenting' : ''">
    <a class="skip-link" href="#main">Skip to content</a>
    <SiteHeader v-if="!presenting" />
    <div class="flex gap-10">
      <main id="main" tabindex="-1" class="min-w-0 flex-1">
        <LandingPage />
        <AtspChapter />
        <RelaxationChapter />
        <TreesChapter />
        <ThinnessChapter />
        <CirculationChapter />
        <ResistanceChapter />
        <MaxEntropyChapter />
        <ConcentrationChapter />
        <SpectralChapter />
        <ConclusionChapter />
      </main>
      <aside v-if="!presenting" class="toc-rail hidden xl:block">
        <div class="sticky top-10">
          <TocList :active-id="activeId" />
        </div>
      </aside>
    </div>
    <SiteFooter v-if="!presenting" />

    <div
      class="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2"
      :class="presenting ? '' : 'xl:hidden'"
    >
      <Button
        v-if="presenting"
        size="icon"
        variant="outline"
        class="size-10 rounded-full bg-background shadow-sm"
        aria-label="Exit presentation mode"
        title="Exit presentation mode (Esc)"
        @click="exit"
      >
        <X class="size-4" aria-hidden="true" />
      </Button>
      <Popover v-model:open="tocOpen">
        <PopoverTrigger as-child>
          <Button
            size="icon"
            variant="outline"
            class="size-10 rounded-full bg-background shadow-sm"
            aria-label="Open table of contents"
            title="Table of contents"
          >
            <TableOfContents class="size-4" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" class="w-64 p-4">
          <TocList :active-id="activeId" @navigate="tocOpen = false" />
        </PopoverContent>
      </Popover>
      <div v-if="presenting" class="flex gap-2">
        <Button
          size="icon"
          variant="outline"
          class="size-10 rounded-full bg-background shadow-sm"
          aria-label="Previous section"
          title="Previous section (left arrow key)"
          :disabled="activeIndex === 0"
          @click="jumpToSection(activeIndex - 1)"
        >
          <ChevronLeft class="size-4" aria-hidden="true" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          class="size-10 rounded-full bg-background shadow-sm"
          aria-label="Next section"
          title="Next section (right arrow key)"
          :disabled="activeIndex >= SECTIONS.length - 1"
          @click="jumpToSection(activeIndex + 1)"
        >
          <ChevronRight class="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AtspChapter from '@/chapters/atsp/AtspChapter.vue'
import RelaxationChapter from '@/chapters/relaxation/RelaxationChapter.vue'
import LandingPage from '@/components/landing/LandingPage.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
</script>

<template>
  <div class="page-shell">
    <a class="skip-link" href="#main">Skip to content</a>
    <SiteHeader />
    <main id="main" tabindex="-1">
      <LandingPage />
      <AtspChapter />
      <RelaxationChapter />
    </main>
    <SiteFooter />
  </div>
</template>

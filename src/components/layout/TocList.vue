<script setup lang="ts">
import { SECTIONS } from '@/lib/sections'

defineProps<{
  activeId: string | null
}>()

const emit = defineEmits<{
  navigate: []
}>()
</script>

<template>
  <nav aria-label="Table of contents">
    <p class="toc-title" aria-hidden="true">CONTENTS</p>
    <ul class="flex flex-col gap-1">
      <li v-for="section in SECTIONS" :key="section.id">
        <a
          :href="`#${section.id}`"
          class="toc-link"
          :class="activeId === section.id ? 'toc-link-active' : ''"
          :aria-current="activeId === section.id ? 'true' : undefined"
          @click="emit('navigate')"
        >
          <span class="toc-number" aria-hidden="true">{{ section.number }}</span>
          <span>{{ section.title }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>

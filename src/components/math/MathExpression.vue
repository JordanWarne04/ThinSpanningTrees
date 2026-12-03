<script setup lang="ts">
import katex from 'katex'
import { computed } from 'vue'

const props = defineProps<{
  /** KaTeX source, authored in the codebase (never user input). */
  expr: string
  /** Render in display (block) mode instead of inline. */
  block?: boolean
}>()

const html = computed(() => katex.renderToString(props.expr, {
  displayMode: props.block,
  output: 'html',
  throwOnError: false,
}))
</script>

<template>
  <!-- KaTeX output of author-controlled source -->
  <div v-if="block" class="math-display" v-html="html" />
  <span v-else v-html="html" />
</template>

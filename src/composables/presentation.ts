import { ref } from 'vue'

const presenting = ref(false)

/**
 * Module-level presentation-mode state, shared by header, shell, and controls.
 * Entering also requests browser fullscreen where supported; leaving fullscreen
 * by any means (Esc, F11, browser UI) ends presentation mode via the
 * fullscreenchange listener registered in App.vue.
 */
export function usePresentation() {
  return {
    presenting,
    enter: () => {
      presenting.value = true
      const root = document.documentElement
      if (!document.fullscreenElement && typeof root.requestFullscreen === 'function') {
        root.requestFullscreen().catch(() => {
          // Fullscreen denial (e.g. missing user gesture) should not block the mode.
        })
      }
    },
    exit: () => {
      presenting.value = false
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {})
      }
    },
  }
}


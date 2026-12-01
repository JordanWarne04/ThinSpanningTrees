import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Track which article section currently crosses the reading band of the viewport. */
export function useActiveSection(ids: string[]): Ref<string | null> {
  const activeId = ref<string | null>(null)
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeId.value = entry.target.id
        }
      }
    }, { rootMargin: '-30% 0px -60% 0px' })
    for (const id of ids) {
      const element = document.getElementById(id)
      if (element) {
        observer.observe(element)
      }
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  return activeId
}

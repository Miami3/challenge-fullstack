import { reactive, ref } from 'vue'
import { fetchWorkDescription } from '@/api/bookDescription.ts'

interface DescriptionState {
  text?: string
  failed?: boolean
}

/**
 * Tracks which book is expanded and lazily loads (and caches) its description.
 * A book only expands once its description has loaded, so the panel opens at its final size.
 */
export function useBookDescriptions() {
  const expandedId = ref<string | null>(null)
  /** Book whose description is currently being fetched. */
  const loadingId = ref<string | null>(null)
  const descriptions = reactive<Record<string, DescriptionState>>({})

  async function toggle(id: string) {
    if (loadingId.value === id) return

    if (expandedId.value === id) {
      expandedId.value = null
      return
    }

    loadingId.value = null // cancels any pending open of another book

    if (!descriptions[id]) {
      loadingId.value = id
      try {
        descriptions[id] = { text: await fetchWorkDescription(id) }
      } catch {
        descriptions[id] = { failed: true }
      }
      // another book was clicked while this one was loading: don't open it
      if (loadingId.value !== id) return
      loadingId.value = null
    }

    expandedId.value = id
  }

  return { expandedId, loadingId, descriptions, toggle }
}

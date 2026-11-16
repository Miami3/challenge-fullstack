import { reactive, ref } from 'vue'
import { fetchWorkDescription } from '@/api/bookDescription.ts'

interface DescriptionState {
  loading: boolean
  text?: string
  failed?: boolean
}

/** Tracks which book is expanded and lazily loads (and caches) its description. */
export function useBookDescriptions() {
  const expandedId = ref<string | null>(null)
  const descriptions = reactive<Record<string, DescriptionState>>({})

  async function toggle(id: string) {
    expandedId.value = expandedId.value === id ? null : id
    if (expandedId.value !== id || descriptions[id]) return
    descriptions[id] = { loading: true }
    try {
      descriptions[id] = { loading: false, text: await fetchWorkDescription(id) }
    } catch {
      descriptions[id] = { loading: false, failed: true }
    }
  }

  return { expandedId, descriptions, toggle }
}

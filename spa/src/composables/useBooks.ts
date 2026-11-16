import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { useFetch } from '@vueuse/core'
import { bookSearchUrl, toBook } from '@/api/books'
import { PAGE_SIZE } from '@/api/config'
import { preloadImages } from '@/utils/preloadImages'
import type { Book, OpenLibrarySearchResponse } from '@/types/book'

interface UseBooksOptions {
  /** Called when `page` is past the last page, e.g. a URL like `?page=999`. */
  onOutOfRange?: (lastPage: number) => void
}

/**
 * Loads one page of books for the given page number.
 *
 * `books` only changes once a page's covers have loaded, so the UI never shows a
 * half-rendered page; until then the previous page stays in place and `loading` is true.
 */
export function useBooks(page: Ref<number>, { onOutOfRange }: UseBooksOptions = {}) {
  const total = ref(0)
  const lastPage = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

  const { data, isFetching, error, onFetchResponse } = useFetch(
    computed(() => bookSearchUrl(page.value)),
    { refetch: true },
  ).json<OpenLibrarySearchResponse>()

  onFetchResponse(() => {
    total.value = data.value?.numFound ?? 0
    if (page.value > lastPage.value) onOutOfRange?.(lastPage.value)
  })

  const books = shallowRef<Book[]>([])
  const preloading = ref(false)
  const loading = computed(() => isFetching.value || preloading.value)

  watch(data, async (response) => {
    if (!response) return
    const next = response.docs.map(toBook)
    preloading.value = true
    await preloadImages(next.map((book) => book.cover))
    // ignore stale results if a newer response arrived meanwhile
    if (data.value !== response) return
    books.value = next
    preloading.value = false
  })

  return { books, total, lastPage, loading, error }
}

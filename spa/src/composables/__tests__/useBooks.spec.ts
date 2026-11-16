import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useBooks } from '../useBooks'
import { PAGE_SIZE } from '@/api/config'
import { preloadImages } from '@/utils/preloadImages'
import type { OpenLibraryDoc } from '@/types/book'

vi.mock('@/utils/preloadImages', () => ({
  preloadImages: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))

const TOTAL = PAGE_SIZE * 3 // 3 pages

const docsForPage = (page: number): OpenLibraryDoc[] =>
  Array.from({ length: PAGE_SIZE }, (_, i) => {
    const n = (page - 1) * PAGE_SIZE + i + 1
    return { key: `/works/OL${n}W`, title: `Book ${n}`, cover_i: n }
  })

const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init)

function mockSearch(handler?: (page: number) => Response | Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const page = Number(new URL(String(input)).searchParams.get('page'))
    return handler?.(page) ?? json({ numFound: TOTAL, docs: docsForPage(page) })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const firstTitle = (books: { value: { title: string }[] }) => books.value[0]?.title

describe('useBooks', () => {
  beforeEach(() => {
    vi.mocked(preloadImages).mockClear()
    vi.mocked(preloadImages).mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts out empty', () => {
    mockSearch()

    const { books, total } = useBooks(ref(1))

    expect(books.value).toEqual([])
    expect(total.value).toBe(0)
  })

  it('is loading while the request is in flight', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    mockSearch(async (page) => {
      await gate
      return json({ numFound: TOTAL, docs: docsForPage(page) })
    })

    const { loading, books } = useBooks(ref(1))
    await vi.waitFor(() => expect(loading.value).toBe(true))

    release()
    await vi.waitFor(() => expect(books.value).toHaveLength(PAGE_SIZE))
    await vi.waitFor(() => expect(loading.value).toBe(false))
  })

  it('loads the requested page and maps it to books', async () => {
    mockSearch()

    const { books, total, lastPage, loading } = useBooks(ref(2))
    await vi.waitFor(() => expect(books.value).toHaveLength(PAGE_SIZE))

    expect(firstTitle(books)).toBe('Book 6')
    expect(books.value[0]!.cover).toContain('/b/id/6-M.jpg')
    expect(total.value).toBe(TOTAL)
    expect(lastPage.value).toBe(3)
    await vi.waitFor(() => expect(loading.value).toBe(false))
  })

  it('preloads the covers before showing a page', async () => {
    let finishPreload!: () => void
    vi.mocked(preloadImages).mockReturnValue(new Promise<void>((r) => (finishPreload = r)))
    mockSearch()

    const { books, loading } = useBooks(ref(1))
    await vi.waitFor(() => expect(preloadImages).toHaveBeenCalled())

    expect(books.value).toEqual([])
    expect(loading.value).toBe(true)
    expect(vi.mocked(preloadImages).mock.calls[0]![0]).toHaveLength(PAGE_SIZE)

    finishPreload()
    await vi.waitFor(() => expect(books.value).toHaveLength(PAGE_SIZE))
    expect(loading.value).toBe(false)
  })

  it('loads a new page when the page changes, keeping the old one until then', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    mockSearch(async (page) => {
      if (page === 2) await gate
      return json({ numFound: TOTAL, docs: docsForPage(page) })
    })
    const page = ref(1)
    const { books, loading } = useBooks(page)
    await vi.waitFor(() => expect(firstTitle(books)).toBe('Book 1'))

    page.value = 2
    await vi.waitFor(() => expect(loading.value).toBe(true))
    expect(firstTitle(books)).toBe('Book 1')

    release()
    await vi.waitFor(() => expect(firstTitle(books)).toBe('Book 6'))
    await vi.waitFor(() => expect(loading.value).toBe(false))
  })

  it('exposes an error when the request fails', async () => {
    mockSearch(() => json({}, { status: 500 }))

    const { error, books } = useBooks(ref(1))

    await vi.waitFor(() => expect(error.value).toBeTruthy())
    expect(books.value).toEqual([])
  })

  describe('onOutOfRange', () => {
    it('is called with the last page when the page is past the end', async () => {
      mockSearch()
      const onOutOfRange = vi.fn<(last: number) => void>()

      useBooks(ref(99), { onOutOfRange })
      await flushPromises()

      await vi.waitFor(() => expect(onOutOfRange).toHaveBeenCalledWith(3))
    })

    it('is not called for a page within range', async () => {
      mockSearch()
      const onOutOfRange = vi.fn<(last: number) => void>()

      const { total } = useBooks(ref(3), { onOutOfRange })
      await vi.waitFor(() => expect(total.value).toBe(TOTAL))

      expect(onOutOfRange).not.toHaveBeenCalled()
    })
  })
})

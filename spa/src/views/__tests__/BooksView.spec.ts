import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import BooksView from '../BooksView.vue'
import { PAGE_SIZE } from '@/api/config'
import type { OpenLibraryDoc } from '@/types/book'

// Covers are real network requests in the browser; resolve instantly in tests.
vi.mock('@/utils/preloadImages', () => ({
  preloadImages: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))

const TOTAL = PAGE_SIZE * 3 + 2 // 4 pages

const docsForPage = (page: number): OpenLibraryDoc[] =>
  Array.from({ length: PAGE_SIZE }, (_, i) => {
    const n = (page - 1) * PAGE_SIZE + i + 1
    return {
      key: `/works/OL${n}W`,
      title: `Book ${n}`,
      author_name: ['Stephen King'],
      first_publish_year: 1970 + n,
      cover_i: n === 2 ? undefined : 1000 + n, // book 2 has no cover
      ratings_average: n === 3 ? undefined : 4.2, // book 3 has no rating
    }
  })

const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init)

type Handler = (url: URL) => Response | Promise<Response>

function mockApi(overrides: { search?: Handler; work?: Handler } = {}) {
  const search: Handler = (url) =>
    json({ numFound: TOTAL, docs: docsForPage(Number(url.searchParams.get('page'))) })
  const work: Handler = (url) =>
    json({ description: `Description of ${url.pathname.split('/').pop()!.replace('.json', '')}` })

  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input))
    return url.pathname.endsWith('/search.json')
      ? (overrides.search ?? search)(url)
      : (overrides.work ?? work)(url)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function mountAt(url = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: BooksView }],
  })
  await router.push(url)
  const wrapper = mount(BooksView, { global: { plugins: [router] } })
  return { wrapper, router }
}

async function mountView(url = '/') {
  const { wrapper, router } = await mountAt(url)
  await vi.waitFor(() => expect(wrapper.findAll('.book').length).toBeGreaterThan(0))
  return Object.assign(wrapper, { router })
}

const titles = (wrapper: Awaited<ReturnType<typeof mountView>>) =>
  wrapper.findAll('.book-title').map((el) => el.text().replace('▾', '').trim())

describe('BooksView', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn<() => void>()
    HTMLDialogElement.prototype.close = vi.fn<() => void>()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('list', () => {
    it('shows one page of books', async () => {
      mockApi()

      const wrapper = await mountView()

      expect(wrapper.findAll('.book')).toHaveLength(PAGE_SIZE)
      expect(titles(wrapper)).toEqual(['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5'])
    })

    it('shows author, publication year and rating for each book', async () => {
      mockApi()

      const wrapper = await mountView()
      const first = wrapper.get('.book')

      expect(first.text()).toContain('Stephen King')
      expect(first.text()).toContain('1971')
      expect(first.text()).toContain('4.2/5')
    })

    it('shows a dash instead of a missing rating', async () => {
      mockApi()

      const wrapper = await mountView()

      expect(wrapper.findAll('.book')[2]!.find('.rating').text()).toContain('—')
    })

    it('links to the stores for each book', async () => {
      mockApi()

      const wrapper = await mountView()
      const links = wrapper.get('.book').findAll('a.buy')

      expect(links.map((a) => a.text())).toEqual(['Amazon', 'iBooks', 'Play Store'])
      for (const link of links) {
        expect(link.attributes('target')).toBe('_blank')
        expect(link.attributes('rel')).toContain('noopener')
      }
    })

    it('only offers the cover viewer for books that have a cover', async () => {
      mockApi()

      const wrapper = await mountView()
      const rows = wrapper.findAll('.book')

      expect(rows[0]!.find('.cover-btn').exists()).toBe(true)
      expect(rows[1]!.find('.cover-btn').exists()).toBe(false)
      expect(rows[1]!.find('.no-cover').exists()).toBe(true)
    })

    it('requests the first page from the API', async () => {
      const fetchMock = mockApi()

      await mountView()

      const url = new URL(String(fetchMock.mock.calls[0]![0]))
      expect(url.searchParams.get('page')).toBe('1')
      expect(url.searchParams.get('limit')).toBe(String(PAGE_SIZE))
    })
  })

  describe('pagination', () => {
    it('shows the current page and the page count', async () => {
      mockApi()

      const wrapper = await mountView()

      expect(wrapper.get('.pager').text()).toContain('Page 1 of 4')
    })

    it('loads and shows the next page', async () => {
      const fetchMock = mockApi()
      const wrapper = await mountView()

      await wrapper.get('[aria-label="Next page"]').trigger('click')
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 6'))

      expect(wrapper.get('.pager').text()).toContain('Page 2 of 4')
      const lastUrl = new URL(String(fetchMock.mock.lastCall![0]))
      expect(lastUrl.searchParams.get('page')).toBe('2')
    })

    it('goes back to the previous page', async () => {
      mockApi()
      const wrapper = await mountView()
      await wrapper.get('[aria-label="Next page"]').trigger('click')
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 6'))

      await wrapper.get('[aria-label="Previous page"]').trigger('click')
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 1'))
    })

    it('keeps showing the old page, behind a spinner, until the next one has loaded', async () => {
      let release!: () => void
      const gate = new Promise<void>((resolve) => (release = resolve))
      mockApi({
        search: async (url) => {
          const page = Number(url.searchParams.get('page'))
          if (page === 2) await gate
          return json({ numFound: TOTAL, docs: docsForPage(page) })
        },
      })
      const wrapper = await mountView()

      await wrapper.get('[aria-label="Next page"]').trigger('click')
      await vi.waitFor(() => expect(wrapper.find('[aria-label="Loading"]').exists()).toBe(true))
      expect(titles(wrapper)[0]).toBe('Book 1')
      expect(wrapper.get('[aria-label="Next page"]').attributes('disabled')).toBeDefined()

      release()
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 6'))
      await flushPromises()
      expect(wrapper.find('[aria-label="Loading"]').exists()).toBe(false)
    })
  })

  describe('page in the URL', () => {
    it('opens the page given in the URL', async () => {
      const fetchMock = mockApi()

      const wrapper = await mountView('/?page=3')

      expect(titles(wrapper)[0]).toBe('Book 11')
      expect(wrapper.get('.pager').text()).toContain('Page 3 of 4')
      expect(new URL(String(fetchMock.mock.calls[0]![0])).searchParams.get('page')).toBe('3')
    })

    it('puts the page in the URL when navigating', async () => {
      mockApi()
      const wrapper = await mountView()
      expect(wrapper.router.currentRoute.value.query).toEqual({})

      await wrapper.get('[aria-label="Next page"]').trigger('click')
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 6'))

      expect(wrapper.router.currentRoute.value.query).toEqual({ page: '2' })
    })

    it('follows the browser back button', async () => {
      mockApi()
      const wrapper = await mountView()
      await wrapper.get('[aria-label="Next page"]').trigger('click')
      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 6'))

      wrapper.router.back()

      await vi.waitFor(() => expect(titles(wrapper)[0]).toBe('Book 1'))
      expect(wrapper.get('.pager').text()).toContain('Page 1 of 4')
    })

    it('shows the first page for an invalid page', async () => {
      mockApi()

      const wrapper = await mountView('/?page=abc')

      expect(titles(wrapper)[0]).toBe('Book 1')
      expect(wrapper.router.currentRoute.value.query).toEqual({})
    })

    it('moves to the last page when the page is past the end', async () => {
      mockApi()

      const wrapper = await mountView('/?page=999')
      await vi.waitFor(() => expect(wrapper.router.currentRoute.value.query).toEqual({ page: '4' }))

      await vi.waitFor(() => expect(wrapper.get('.pager').text()).toContain('Page 4 of 4'))
    })

    it('does not leave the out-of-range page in the history', async () => {
      mockApi()
      const wrapper = await mountView('/?page=999')
      await vi.waitFor(() => expect(wrapper.router.currentRoute.value.query).toEqual({ page: '4' }))

      wrapper.router.back()
      await flushPromises()

      // nothing to go back to: we are still on the corrected page
      expect(wrapper.router.currentRoute.value.query).toEqual({ page: '4' })
    })
  })

  describe('details', () => {
    it('is collapsed by default', async () => {
      mockApi()

      const wrapper = await mountView()

      expect(wrapper.find('.details').exists()).toBe(false)
      expect(wrapper.get('.book-title').attributes('aria-expanded')).toBe('false')
    })

    it('expands the description when a book title is clicked', async () => {
      mockApi()
      const wrapper = await mountView()

      await wrapper.get('.book-title').trigger('click')
      await vi.waitFor(() => expect(wrapper.find('.details').exists()).toBe(true))

      expect(wrapper.get('.details').text()).toBe('Description of OL1W')
      expect(wrapper.get('.book-title').attributes('aria-expanded')).toBe('true')
    })

    it('expands when anywhere on the row is clicked', async () => {
      mockApi()
      const wrapper = await mountView()

      await wrapper.get('.summary').trigger('click')

      await vi.waitFor(() => expect(wrapper.find('.details').exists()).toBe(true))
    })

    it('collapses again on a second click', async () => {
      mockApi()
      const wrapper = await mountView()
      await wrapper.get('.book-title').trigger('click')
      await vi.waitFor(() => expect(wrapper.find('.details').exists()).toBe(true))

      await wrapper.get('.book-title').trigger('click')

      await vi.waitFor(() => expect(wrapper.find('.details').exists()).toBe(false))
    })

    it('keeps a single book expanded at a time', async () => {
      mockApi()
      const wrapper = await mountView()
      const buttons = wrapper.findAll('.book-title')

      await buttons[0]!.trigger('click')
      await vi.waitFor(() => expect(wrapper.findAll('.details')).toHaveLength(1))
      await buttons[1]!.trigger('click')

      await vi.waitFor(() => expect(wrapper.get('.details').text()).toBe('Description of OL2W'))
      expect(wrapper.findAll('.details')).toHaveLength(1)
    })

    it('stays closed, and shows a spinner, while the description is loading', async () => {
      let release!: () => void
      const gate = new Promise<void>((resolve) => (release = resolve))
      mockApi({
        work: async () => {
          await gate
          return json({ description: 'Late text' })
        },
      })
      const wrapper = await mountView()

      await wrapper.get('.book-title').trigger('click')

      expect(wrapper.find('.mini-spinner').exists()).toBe(true)
      expect(wrapper.find('.details').exists()).toBe(false)

      release()
      await vi.waitFor(() => expect(wrapper.get('.details').text()).toBe('Late text'))
      expect(wrapper.find('.mini-spinner').exists()).toBe(false)
    })

    it('does not toggle when a store link is clicked', async () => {
      const fetchMock = mockApi()
      const wrapper = await mountView()
      const callsBefore = fetchMock.mock.calls.length

      await wrapper.get('a.buy').trigger('click')
      await flushPromises()

      expect(wrapper.find('.details').exists()).toBe(false)
      expect(fetchMock.mock.calls.length).toBe(callsBefore)
    })

    it('tells the user when a book has no description', async () => {
      mockApi({ work: () => json({}) })
      const wrapper = await mountView()

      await wrapper.get('.book-title').trigger('click')

      await vi.waitFor(() =>
        expect(wrapper.get('.details').text()).toBe('No description available for this book.'),
      )
    })

    it('tells the user when the description could not be loaded', async () => {
      mockApi({ work: () => json({}, { status: 500 }) })
      const wrapper = await mountView()

      await wrapper.get('.book-title').trigger('click')

      await vi.waitFor(() =>
        expect(wrapper.get('.details').text()).toBe("Couldn't load the description."),
      )
    })
  })

  describe('cover viewer', () => {
    it('opens the large cover when a cover is clicked', async () => {
      mockApi()
      const wrapper = await mountView()

      await wrapper.get('.cover-btn').trigger('click')

      const img = wrapper.get('dialog img')
      expect(img.attributes('src')).toBe('https://covers.openlibrary.org/b/id/1001-L.jpg')
      expect(img.attributes('alt')).toBe('Book 1')
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled()
    })

    it('does not expand the details when a cover is clicked', async () => {
      mockApi()
      const wrapper = await mountView()

      await wrapper.get('.cover-btn').trigger('click')
      await flushPromises()

      expect(wrapper.find('.details').exists()).toBe(false)
    })

    it('closes when the dialog is clicked', async () => {
      mockApi()
      const wrapper = await mountView()
      await wrapper.get('.cover-btn').trigger('click')

      await wrapper.get('dialog').trigger('click')

      expect(wrapper.find('dialog img').exists()).toBe(false)
    })
  })

  describe('errors', () => {
    it('shows an error message when the books cannot be loaded', async () => {
      mockApi({ search: () => json({}, { status: 500 }) })

      const { wrapper } = await mountAt()

      await vi.waitFor(() => expect(wrapper.find('[role="alert"]').exists()).toBe(true))
      expect(wrapper.get('[role="alert"]').text()).toBe('Failed to load books.')
      expect(wrapper.find('.book').exists()).toBe(false)
    })
  })
})

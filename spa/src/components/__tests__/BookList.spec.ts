import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BookList from '../BookList.vue'
import BookRow from '../BookRow.vue'
import { fetchWorkDescription } from '@/api/bookDescription'
import type { Book } from '@/types/book'

vi.mock('@/api/bookDescription', () => ({
  fetchWorkDescription: vi.fn<(id: string) => Promise<string>>(),
}))

const makeBook = (n: number): Book => ({
  id: `/works/OL${n}W`,
  title: `Book ${n}`,
  authors: 'Stephen King',
  published: 1970 + n,
  rating: 4,
  cover: `https://covers.test/${n}-M.jpg`,
  largeCover: `https://covers.test/${n}-L.jpg`,
  buyLinks: [],
})

const books = [makeBook(1), makeBook(2), makeBook(3)]

describe('BookList', () => {
  beforeEach(() => {
    vi.mocked(fetchWorkDescription).mockReset()
    vi.mocked(fetchWorkDescription).mockImplementation(async (id) => `About ${id}`)
  })

  it('renders a row for every book, in order', () => {
    const wrapper = mount(BookList, { props: { books } })

    const rows = wrapper.findAllComponents(BookRow)
    expect(rows.map((row) => row.props('book').title)).toEqual(['Book 1', 'Book 2', 'Book 3'])
  })

  it('renders the column headers, hidden from assistive tech', () => {
    const wrapper = mount(BookList, { props: { books } })

    const header = wrapper.get('.columns')
    expect(header.text()).toBe('TitlePublishedRatingBuy on')
    expect(header.attributes('aria-hidden')).toBe('true')
  })

  it('renders an empty list without rows', () => {
    const wrapper = mount(BookList, { props: { books: [] } })

    expect(wrapper.findAllComponents(BookRow)).toHaveLength(0)
  })

  it('marks the list busy while refreshing', () => {
    const busy = mount(BookList, { props: { books, busy: true } })
    const idle = mount(BookList, { props: { books, busy: false } })

    expect(busy.get('ul').attributes('aria-busy')).toBe('true')
    expect(idle.get('ul').attributes('aria-busy')).toBe('false')
  })

  it("re-emits a row's cover request", async () => {
    const wrapper = mount(BookList, { props: { books } })

    await wrapper.findAllComponents(BookRow)[1]!.get('.cover-btn').trigger('click')

    expect(wrapper.emitted('view-cover')).toEqual([
      [{ src: 'https://covers.test/2-L.jpg', alt: 'Book 2' }],
    ])
  })

  describe('expanding', () => {
    it('keeps every row collapsed at first', () => {
      const wrapper = mount(BookList, { props: { books } })

      for (const row of wrapper.findAllComponents(BookRow)) {
        expect(row.props('expanded')).toBe(false)
      }
    })

    it('expands a row with its loaded description', async () => {
      const wrapper = mount(BookList, { props: { books } })

      await wrapper.findAllComponents(BookRow)[0]!.get('.summary').trigger('click')
      await vi.waitFor(() =>
        expect(wrapper.findAllComponents(BookRow)[0]!.props('expanded')).toBe(true),
      )

      expect(wrapper.findAllComponents(BookRow)[0]!.props('description')).toEqual({
        text: 'About /works/OL1W',
      })
    })

    it('tells the row its description is loading', async () => {
      let release!: (text: string) => void
      vi.mocked(fetchWorkDescription).mockReturnValue(new Promise((r) => (release = r)))
      const wrapper = mount(BookList, { props: { books } })

      await wrapper.findAllComponents(BookRow)[0]!.get('.summary').trigger('click')

      const [first, second] = wrapper.findAllComponents(BookRow)
      expect(first!.props('loading')).toBe(true)
      expect(first!.props('expanded')).toBe(false)
      expect(second!.props('loading')).toBe(false)

      release('Late')
      await flushPromises()
      expect(wrapper.findAllComponents(BookRow)[0]!.props('expanded')).toBe(true)
    })

    it('collapses the previous row when another opens', async () => {
      const wrapper = mount(BookList, { props: { books } })
      await wrapper.findAllComponents(BookRow)[0]!.get('.summary').trigger('click')
      await vi.waitFor(() =>
        expect(wrapper.findAllComponents(BookRow)[0]!.props('expanded')).toBe(true),
      )

      await wrapper.findAllComponents(BookRow)[1]!.get('.summary').trigger('click')
      await vi.waitFor(() =>
        expect(wrapper.findAllComponents(BookRow)[1]!.props('expanded')).toBe(true),
      )

      expect(wrapper.findAllComponents(BookRow)[0]!.props('expanded')).toBe(false)
    })
  })
})

import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BookRow from '../BookRow.vue'
import type { Book } from '@/types/book'

const book: Book = {
  id: '/works/OL1W',
  title: 'It',
  authors: 'Stephen King',
  published: 1986,
  rating: 4.1,
  cover: 'https://covers.test/1-M.jpg',
  largeCover: 'https://covers.test/1-L.jpg',
  buyLinks: [
    { label: 'Amazon', href: 'https://amazon.test/it' },
    { label: 'iBooks', href: 'https://apple.test/it' },
  ],
}

function mountRow(props: Partial<InstanceType<typeof BookRow>['$props']> = {}) {
  return mount(BookRow, {
    props: { book, expanded: false, loading: false, ...props },
  })
}

describe('BookRow', () => {
  it('shows the title, author, year and rating', () => {
    const text = mountRow().text()

    expect(text).toContain('It')
    expect(text).toContain('Stephen King')
    expect(text).toContain('1986')
    expect(text).toContain('4.1/5')
  })

  it('shows a dash for a missing year and rating, and no star', () => {
    const wrapper = mountRow({ book: { ...book, published: '', rating: undefined } })

    expect(wrapper.get('.published').text()).toContain('—')
    expect(wrapper.get('.rating').text()).toContain('—')
    expect(wrapper.find('.star').exists()).toBe(false)
  })

  it('renders a link for each store that opens in a new tab', () => {
    const links = mountRow().findAll('a.buy')

    expect(links.map((a) => a.attributes('href'))).toEqual([
      'https://amazon.test/it',
      'https://apple.test/it',
    ])
    for (const link of links) expect(link.attributes('rel')).toContain('noopener')
  })

  describe('cover', () => {
    it('is a button that asks to view the large cover', async () => {
      const wrapper = mountRow()

      await wrapper.get('.cover-btn').trigger('click')

      expect(wrapper.emitted('view-cover')).toEqual([[{ src: book.largeCover, alt: 'It' }]])
    })

    it('does not toggle the row when clicked', async () => {
      const wrapper = mountRow()

      await wrapper.get('.cover-btn').trigger('click')

      expect(wrapper.emitted('toggle')).toBeUndefined()
    })

    it('shows a placeholder when the book has no cover', () => {
      const wrapper = mountRow({ book: { ...book, cover: undefined, largeCover: undefined } })

      expect(wrapper.find('.cover-btn').exists()).toBe(false)
      expect(wrapper.find('.no-cover').exists()).toBe(true)
    })
  })

  describe('toggling', () => {
    it('emits toggle when the row is clicked', async () => {
      const wrapper = mountRow()

      await wrapper.get('.summary').trigger('click')

      expect(wrapper.emitted('toggle')).toHaveLength(1)
    })

    it('emits toggle once when the title button is clicked', async () => {
      const wrapper = mountRow()

      await wrapper.get('.book-title').trigger('click')

      expect(wrapper.emitted('toggle')).toHaveLength(1)
    })

    it('does not toggle when a store link is clicked', async () => {
      const wrapper = mountRow()

      await wrapper.get('a.buy').trigger('click')

      expect(wrapper.emitted('toggle')).toBeUndefined()
    })
  })

  describe('details', () => {
    it('reflects the expanded state for assistive tech', () => {
      expect(mountRow().get('.book-title').attributes('aria-expanded')).toBe('false')
      expect(mountRow({ expanded: true }).get('.book-title').attributes('aria-expanded')).toBe(
        'true',
      )
    })

    it('is hidden while collapsed', () => {
      expect(
        mountRow({ description: { text: 'Text' } })
          .find('.details')
          .exists(),
      ).toBe(false)
    })

    it('shows the description when expanded', () => {
      const wrapper = mountRow({ expanded: true, description: { text: 'A scary book.' } })

      expect(wrapper.get('.details').text()).toBe('A scary book.')
      expect(wrapper.get('.details').attributes('id')).toBe('details-/works/OL1W')
      expect(wrapper.get('.book-title').attributes('aria-controls')).toBe('details-/works/OL1W')
    })

    it('says so when the description failed to load', () => {
      const wrapper = mountRow({ expanded: true, description: { failed: true } })

      expect(wrapper.get('.details').text()).toBe("Couldn't load the description.")
    })

    it('says so when there is no description', () => {
      const wrapper = mountRow({ expanded: true, description: { text: '' } })

      expect(wrapper.get('.details').text()).toBe('No description available for this book.')
    })
  })

  it('shows a spinner instead of the chevron while the description loads', () => {
    const loading = mountRow({ loading: true })
    const idle = mountRow()

    expect(loading.find('.mini-spinner').exists()).toBe(true)
    expect(loading.find('.chevron').exists()).toBe(false)
    expect(idle.find('.mini-spinner').exists()).toBe(false)
    expect(idle.find('.chevron').exists()).toBe(true)
  })

  it('marks an expanded row as open', () => {
    expect(mountRow({ expanded: true }).get('.book').classes()).toContain('open')
    expect(mountRow().get('.book').classes()).not.toContain('open')
  })
})

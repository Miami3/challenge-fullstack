import { describe, it, expect } from 'vitest'
import { bookSearchUrl, toBook } from '../books'
import { API_URL, PAGE_SIZE, SEARCH_AUTHOR, SEARCH_FIELDS } from '../config'
import type { OpenLibraryDoc } from '@/types/book'

describe('bookSearchUrl', () => {
  it('targets the search endpoint of the configured API', () => {
    const url = new URL(bookSearchUrl(1))

    expect(`${url.origin}${url.pathname}`).toBe(`${API_URL}/search.json`)
  })

  it('sends the configured author, fields and page size', () => {
    const { searchParams } = new URL(bookSearchUrl(3))

    expect(searchParams.get('author')).toBe(SEARCH_AUTHOR)
    expect(searchParams.get('fields')).toBe(SEARCH_FIELDS)
    expect(searchParams.get('limit')).toBe(String(PAGE_SIZE))
    expect(searchParams.get('page')).toBe('3')
  })

  it('allows overriding the page size', () => {
    expect(new URL(bookSearchUrl(1, 20)).searchParams.get('limit')).toBe('20')
  })
})

describe('toBook', () => {
  const doc: OpenLibraryDoc = {
    key: '/works/OL81613W',
    title: 'It',
    author_name: ['Stephen King', 'Peter Straub'],
    first_publish_year: 1986,
    cover_i: 8569284,
    ratings_average: 4.1,
  }

  it('maps all fields of a complete result', () => {
    expect(toBook(doc)).toMatchObject({
      id: '/works/OL81613W',
      title: 'It',
      authors: 'Stephen King, Peter Straub',
      published: 1986,
      rating: 4.1,
      cover: 'https://covers.openlibrary.org/b/id/8569284-M.jpg',
      largeCover: 'https://covers.openlibrary.org/b/id/8569284-L.jpg',
    })
  })

  it('builds buy links from the title', () => {
    expect(toBook(doc).buyLinks.map((link) => link.label)).toEqual([
      'Amazon',
      'iBooks',
      'Play Store',
    ])
  })

  it('falls back gracefully when optional data is missing', () => {
    const book = toBook({ key: '/works/OL1W', title: 'Untitled' })

    expect(book.authors).toBe('Unknown author')
    expect(book.published).toBe('')
    expect(book.rating).toBeUndefined()
    expect(book.cover).toBeUndefined()
    expect(book.largeCover).toBeUndefined()
  })
})

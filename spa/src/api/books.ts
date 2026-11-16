import { API_URL, PAGE_SIZE, SEARCH_AUTHOR, SEARCH_FIELDS } from '@/api/config'
import { buyLinks } from '@/utils/buyLinks'
import type { Book, OpenLibraryDoc } from '@/types/book'

/** URL of the Open Library search for one page of books. */
export function bookSearchUrl(page: number, limit = PAGE_SIZE): string {
  const params = new URLSearchParams({
    author: SEARCH_AUTHOR,
    limit: String(limit),
    page: String(page),
    fields: SEARCH_FIELDS,
  })
  return `${API_URL}/search.json?${params}`
}

function coverUrl(coverId: number | undefined, size: 'M' | 'L'): string | undefined {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : undefined
}

/** Maps an Open Library search result to the UI's book model. */
export function toBook(doc: OpenLibraryDoc): Book {
  return {
    id: doc.key,
    title: doc.title,
    authors: doc.author_name?.join(', ') ?? 'Unknown author',
    published: doc.first_publish_year ?? '',
    rating: doc.ratings_average,
    buyLinks: buyLinks(doc.title),
    cover: coverUrl(doc.cover_i, 'M'),
    largeCover: coverUrl(doc.cover_i, 'L'),
  }
}

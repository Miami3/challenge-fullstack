/** A single result as returned by the Open Library search API. */
export interface OpenLibraryDoc {
  key: string
  title: string
  author_name?: string[]
  first_publish_year?: number
  cover_i?: number
  ratings_average?: number
}

/** Response of `https://openlibrary.org/search.json`. */
export interface OpenLibrarySearchResponse {
  numFound: number
  docs: OpenLibraryDoc[]
}

/** Response of `https://openlibrary.org/works/{id}.json` (only the fields we use). */
export interface OpenLibraryWork {
  description?: string | { value: string }
}

/** A link to a store where a book can be bought. */
export interface BuyLink {
  label: string
  href: string
}

/** Book model used by the UI. */
export interface Book {
  id: string
  title: string
  authors: string
  published: number | ''
  rating?: number
  buyLinks: BuyLink[]
  cover?: string
  largeCover?: string
}

/** Image currently shown in the full-screen viewer. */
export interface ViewedImage {
  src: string
  alt: string
}

/** Loaded state of a book's description: its text, or a failure. */
export interface BookDescription {
  text?: string
  failed?: boolean
}

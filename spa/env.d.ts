/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Open Library API, e.g. https://openlibrary.org */
  readonly VITE_API_URL: string
  /** Number of books per page */
  readonly VITE_PAGE_SIZE: string
  /** Author to search for */
  readonly VITE_SEARCH_AUTHOR: string
  /** Comma-separated Open Library fields to request */
  readonly VITE_SEARCH_FIELDS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

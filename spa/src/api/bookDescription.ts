import { API_URL } from '@/api/config'
import type { OpenLibraryWork } from '@/types/book'

/** Strip the Markdown from Open Library descriptions, ideally to use 3rd party lib */
function toPlainText(text: string): string {
  return text
    .split(/\r?\n-{2,}\r?\n|\r?\n\r?\n\s*\(?\[?Source/i)[0]! // drop trailing "---" sections / source notes
    .replace(/^#+\s.*$/gm, '') // headings (e.g. "Read this book online" banners)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // [text](url) -> text
    .replace(/[*_`]+/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export async function fetchWorkDescription(workKey: string): Promise<string> {
  const res = await fetch(`${API_URL}${workKey}.json`)
  if (!res.ok) throw new Error(`Failed to load description (${res.status})`)
  const work: OpenLibraryWork = await res.json()
  const raw = typeof work.description === 'string' ? work.description : work.description?.value
  return raw ? toPlainText(raw) : ''
}

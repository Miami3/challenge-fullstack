import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchWorkDescription } from '../bookDescription'
import { API_URL } from '../config'

function mockWork(body: unknown, init: ResponseInit = {}) {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(JSON.stringify(body), init))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('fetchWorkDescription', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requests the work from the configured API', async () => {
    const fetchMock = mockWork({ description: 'Hello' })

    await fetchWorkDescription('/works/OL1W')

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/works/OL1W.json`)
  })

  it('reads a plain string description', async () => {
    mockWork({ description: 'A scary book.' })

    await expect(fetchWorkDescription('/works/OL1W')).resolves.toBe('A scary book.')
  })

  it('reads a { type, value } description', async () => {
    mockWork({ description: { type: '/type/text', value: 'A scary book.' } })

    await expect(fetchWorkDescription('/works/OL1W')).resolves.toBe('A scary book.')
  })

  it('returns an empty string when the work has no description', async () => {
    mockWork({})

    await expect(fetchWorkDescription('/works/OL1W')).resolves.toBe('')
  })

  it('throws when the request fails', async () => {
    mockWork({}, { status: 500 })

    await expect(fetchWorkDescription('/works/OL1W')).rejects.toThrow('500')
  })

  describe('markdown clean-up', () => {
    const clean = async (description: string) => {
      mockWork({ description })
      return fetchWorkDescription('/works/OL1W')
    }

    it('removes heading banners', async () => {
      const text = await clean('### [▶ Read this book online](https://x.test)\n\nThe real text.')

      expect(text).toBe('The real text.')
    })

    it('keeps link text but drops the URL', async () => {
      expect(await clean('See [the novel](https://x.test/it) now.')).toBe('See the novel now.')
    })

    it('removes emphasis markers', async () => {
      expect(await clean('A *scary* and **long** book.')).toBe('A scary and long book.')
    })

    it('drops trailing sections after a horizontal rule', async () => {
      expect(await clean('Main text.\n\n----------\nExtra links and noise')).toBe('Main text.')
    })

    it('drops trailing source notes', async () => {
      expect(await clean('Main text.\n\n(Source: Wikipedia)')).toBe('Main text.')
    })

    it('collapses runs of blank lines', async () => {
      expect(await clean('One.\n\n\n\n\nTwo.')).toBe('One.\n\nTwo.')
    })
  })
})

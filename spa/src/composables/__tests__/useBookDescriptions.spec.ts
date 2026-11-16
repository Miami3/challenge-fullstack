import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useBookDescriptions } from '../useBookDescriptions'
import { fetchWorkDescription } from '@/api/bookDescription'

vi.mock('@/api/bookDescription', () => ({
  fetchWorkDescription: vi.fn<(id: string) => Promise<string>>(),
}))

const fetchMock = vi.mocked(fetchWorkDescription)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useBookDescriptions', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('starts with nothing expanded or loading', () => {
    const { expandedId, loadingId } = useBookDescriptions()

    expect(expandedId.value).toBeNull()
    expect(loadingId.value).toBeNull()
  })

  it('only expands a book after its description has loaded', async () => {
    const request = deferred<string>()
    fetchMock.mockReturnValue(request.promise)
    const { expandedId, loadingId, descriptions, toggle } = useBookDescriptions()

    const pending = toggle('a')
    expect(loadingId.value).toBe('a')
    expect(expandedId.value).toBeNull()

    request.resolve('About A')
    await pending

    expect(expandedId.value).toBe('a')
    expect(loadingId.value).toBeNull()
    expect(descriptions.a).toEqual({ text: 'About A' })
  })

  it('collapses an expanded book when toggled again', async () => {
    fetchMock.mockResolvedValue('About A')
    const { expandedId, toggle } = useBookDescriptions()

    await toggle('a')
    await toggle('a')

    expect(expandedId.value).toBeNull()
  })

  it('fetches each description only once', async () => {
    fetchMock.mockResolvedValue('About A')
    const { expandedId, toggle } = useBookDescriptions()

    await toggle('a')
    await toggle('a')
    await toggle('a')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(expandedId.value).toBe('a')
  })

  it('shows only one expanded book at a time', async () => {
    fetchMock.mockImplementation(async (id) => `About ${id}`)
    const { expandedId, toggle } = useBookDescriptions()

    await toggle('a')
    await toggle('b')

    expect(expandedId.value).toBe('b')
  })

  it('still expands and records a failure when loading fails', async () => {
    fetchMock.mockRejectedValue(new Error('boom'))
    const { expandedId, descriptions, toggle } = useBookDescriptions()

    await toggle('a')

    expect(descriptions.a).toEqual({ failed: true })
    expect(expandedId.value).toBe('a')
  })

  it('ignores clicks on a book that is already loading', async () => {
    const request = deferred<string>()
    fetchMock.mockReturnValue(request.promise)
    const { toggle } = useBookDescriptions()

    const first = toggle('a')
    await toggle('a')
    request.resolve('About A')
    await first

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not open a book whose load was overtaken by another click', async () => {
    const slow = deferred<string>()
    fetchMock.mockImplementation((id) => (id === 'a' ? slow.promise : Promise.resolve('About B')))
    const { expandedId, loadingId, descriptions, toggle } = useBookDescriptions()

    const first = toggle('a')
    await toggle('b')
    slow.resolve('About A')
    await first

    expect(expandedId.value).toBe('b')
    expect(loadingId.value).toBeNull()
    // the late response is still cached for next time
    expect(descriptions.a).toEqual({ text: 'About A' })
  })
})

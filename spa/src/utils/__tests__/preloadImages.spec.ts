import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { preloadImages } from '../preloadImages'

class FakeImage {
  static instances: FakeImage[] = []
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''

  constructor() {
    FakeImage.instances.push(this)
  }
}

describe('preloadImages', () => {
  beforeEach(() => {
    FakeImage.instances = []
    vi.stubGlobal('Image', FakeImage)
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('resolves immediately when there is nothing to load', async () => {
    await expect(preloadImages([undefined, undefined])).resolves.toBeUndefined()
    expect(FakeImage.instances).toHaveLength(0)
  })

  it('starts loading every defined url and skips undefined ones', () => {
    void preloadImages(['a.jpg', undefined, 'b.jpg'])

    expect(FakeImage.instances.map((img) => img.src)).toEqual(['a.jpg', 'b.jpg'])
  })

  it('waits until all images have loaded', async () => {
    let resolved = false
    const promise = preloadImages(['a.jpg', 'b.jpg']).then(() => (resolved = true))

    FakeImage.instances[0]!.onload!()
    await vi.advanceTimersByTimeAsync(0)
    expect(resolved).toBe(false)

    FakeImage.instances[1]!.onload!()
    await promise
    expect(resolved).toBe(true)
  })

  it('treats a failed image as done so it never blocks the page', async () => {
    const promise = preloadImages(['broken.jpg'])

    FakeImage.instances[0]!.onerror!()

    await expect(promise).resolves.toBeUndefined()
  })

  it('gives up after the timeout when an image never settles', async () => {
    const promise = preloadImages(['slow.jpg'], 5_000)

    await vi.advanceTimersByTimeAsync(5_000)

    await expect(promise).resolves.toBeUndefined()
  })
})

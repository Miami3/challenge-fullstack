import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { parsePage, usePageParam } from '../usePageParam'

describe('parsePage', () => {
  it.each([
    ['3', 3],
    ['1', 1],
    ['120', 120],
  ])('reads %j as page %i', (value, expected) => {
    expect(parsePage(value)).toBe(expected)
  })

  it.each([undefined, null, '', 'abc', '0', '-2', '1.5', '2abc', ' 3', '1e3', String(2 ** 60)])(
    'falls back to page 1 for %j',
    (value) => {
      expect(parsePage(value)).toBe(1)
    },
  )

  it('uses the first value when the parameter is repeated', () => {
    expect(parsePage(['4', '9'])).toBe(4)
  })
})

async function setup(initialUrl = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  await router.push(initialUrl)

  let result!: ReturnType<typeof usePageParam>
  const Host = defineComponent({
    setup() {
      result = usePageParam()
      return () => null
    },
  })
  mount(Host, { global: { plugins: [router] } })
  await flushPromises()

  return { router, ...result }
}

describe('usePageParam', () => {
  it('defaults to the first page', async () => {
    const { page } = await setup('/')

    expect(page.value).toBe(1)
  })

  it('reads the page from the URL', async () => {
    const { page } = await setup('/?page=4')

    expect(page.value).toBe(4)
  })

  it('writes the page to the URL, keeping a history entry', async () => {
    const { page, router } = await setup('/')

    page.value = 3
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ page: '3' })
    router.back()
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
  })

  it('keeps the first page out of the URL', async () => {
    const { page, router } = await setup('/?page=3')

    page.value = 1
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
  })

  it('keeps unrelated query parameters when changing page', async () => {
    const { page, router } = await setup('/?sort=rating')

    page.value = 2
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ sort: 'rating', page: '2' })
  })

  it('follows the URL when it changes, e.g. via the back button', async () => {
    const { page, router } = await setup('/?page=2')

    await router.push('/?page=5')

    expect(page.value).toBe(5)
  })

  it('replaces the current history entry with replacePage', async () => {
    const { replacePage, router } = await setup('/')
    await router.push('/?page=9')

    await replacePage(4)

    expect(router.currentRoute.value.query).toEqual({ page: '4' })
    router.back()
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
  })

  it.each(['abc', '0', '-1', '1', '007'])('normalises ?page=%s in the URL', async (junk) => {
    const { router } = await setup(`/?page=${junk}`)

    const expected = junk === '007' ? { page: '7' } : {}
    expect(router.currentRoute.value.query).toEqual(expected)
  })
})

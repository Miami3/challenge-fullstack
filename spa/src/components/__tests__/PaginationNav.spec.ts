import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PaginationNav from '../PaginationNav.vue'
import { PAGE_SIZE } from '@/api/config'

function mountNav(props: { modelValue: number; total: number; disabled?: boolean }) {
  const wrapper = mount(PaginationNav, {
    props: {
      ...props,
      // behave like `v-model`: feed the emitted page back in
      'onUpdate:modelValue': (page: number) => wrapper.setProps({ modelValue: page }),
    },
  })
  return wrapper
}

const buttons = (wrapper: ReturnType<typeof mountNav>) => ({
  prev: wrapper.get('[aria-label="Previous page"]'),
  next: wrapper.get('[aria-label="Next page"]'),
})

describe('PaginationNav', () => {
  it('shows the current page and the total number of pages', () => {
    const wrapper = mountNav({ modelValue: 2, total: PAGE_SIZE * 4 })

    expect(wrapper.text()).toContain('Page 2 of 4')
  })

  it('rounds the page count up for a partially filled last page', () => {
    const wrapper = mountNav({ modelValue: 1, total: PAGE_SIZE * 3 + 1 })

    expect(wrapper.text()).toContain('Page 1 of 4')
  })

  it('renders nothing when everything fits on a single page', () => {
    const wrapper = mountNav({ modelValue: 1, total: PAGE_SIZE })

    expect(wrapper.find('nav').exists()).toBe(false)
  })

  it('disables "previous" on the first page', () => {
    const { prev, next } = buttons(mountNav({ modelValue: 1, total: PAGE_SIZE * 3 }))

    expect(prev.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeUndefined()
  })

  it('disables "next" on the last page', () => {
    const { prev, next } = buttons(mountNav({ modelValue: 3, total: PAGE_SIZE * 3 }))

    expect(prev.attributes('disabled')).toBeUndefined()
    expect(next.attributes('disabled')).toBeDefined()
  })

  it('emits the new page when moving forward and back', async () => {
    const wrapper = mountNav({ modelValue: 2, total: PAGE_SIZE * 3 })
    const { prev, next } = buttons(wrapper)

    await next.trigger('click')
    await prev.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[3], [2]])
  })

  it('disables both buttons while disabled, e.g. during loading', () => {
    const { prev, next } = buttons(
      mountNav({ modelValue: 2, total: PAGE_SIZE * 3, disabled: true }),
    )

    expect(prev.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeDefined()
  })

  it('has an accessible navigation landmark', () => {
    const wrapper = mountNav({ modelValue: 1, total: PAGE_SIZE * 2 })

    expect(wrapper.get('nav').attributes('aria-label')).toBe('Pagination')
  })
})

import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import LoadingOverlay from '../LoadingOverlay.vue'

describe('LoadingOverlay', () => {
  it('is rendered, and announced as a status, while active', () => {
    const wrapper = mount(LoadingOverlay, { props: { active: true } })

    const overlay = wrapper.get('[role="status"]')
    expect(overlay.attributes('aria-label')).toBe('Loading')
  })

  it('renders nothing while inactive', () => {
    const wrapper = mount(LoadingOverlay, { props: { active: false } })

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('appears and disappears as `active` changes', async () => {
    const wrapper = mount(LoadingOverlay, { props: { active: false } })

    await wrapper.setProps({ active: true })
    expect(wrapper.find('[role="status"]').exists()).toBe(true)

    await wrapper.setProps({ active: false })
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })
})

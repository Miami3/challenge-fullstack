import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ImageViewer from '../ImageViewer.vue'

const image = { src: 'https://example.test/cover-L.jpg', alt: 'It' }

describe('ImageViewer', () => {
  const showModal = vi.fn<() => void>()
  const close = vi.fn<() => void>()

  beforeEach(() => {
    showModal.mockReset()
    close.mockReset()
    // jsdom does not implement the dialog API
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })

  it('renders no image while closed', () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: null } })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(showModal).not.toHaveBeenCalled()
  })

  it('opens the modal dialog when an image is set', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: null } })

    await wrapper.setProps({ modelValue: image })

    expect(showModal).toHaveBeenCalledOnce()
    const img = wrapper.get('img')
    expect(img.attributes('src')).toBe(image.src)
    expect(img.attributes('alt')).toBe(image.alt)
  })

  it('shows a spinner and hides the image until it has loaded', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: null } })

    await wrapper.setProps({ modelValue: image })

    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.get('img').attributes('hidden')).toBeDefined()

    await wrapper.get('img').trigger('load')

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.get('img').attributes('hidden')).toBeUndefined()
  })

  it('stops the spinner when the image fails to load', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: null } })
    await wrapper.setProps({ modelValue: image })

    await wrapper.get('img').trigger('error')

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('shows the spinner again for the next image', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: image } })
    await nextTick()
    await wrapper.get('img').trigger('load')
    await wrapper.setProps({ modelValue: null })

    await wrapper.setProps({ modelValue: { src: 'other.jpg', alt: 'Misery' } })

    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })

  it('closes the dialog when the model is cleared', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: image } })

    await wrapper.setProps({ modelValue: null })

    expect(close).toHaveBeenCalledOnce()
  })

  it('clears the model when the dialog is clicked', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: image } })

    await wrapper.get('dialog').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
  })

  it('clears the model when the dialog closes itself, e.g. via Escape', async () => {
    const wrapper = mount(ImageViewer, { props: { modelValue: image } })

    await wrapper.get('dialog').trigger('close')

    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
  })
})

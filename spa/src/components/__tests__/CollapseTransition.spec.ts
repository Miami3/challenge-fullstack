import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import CollapseTransition from '../CollapseTransition.vue'

const Host = defineComponent({
  components: { CollapseTransition },
  props: { open: Boolean },
  template: '<CollapseTransition><div v-if="open" class="panel">Hi</div></CollapseTransition>',
})

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce, media: query }))
}

const endTransition = (el: Element, propertyName = 'height') =>
  el.dispatchEvent(Object.assign(new Event('transitionend'), { propertyName }))

// VTU stubs <Transition> by default; the real one is needed to run the JS hooks
const mountHost = (open = false) =>
  mount(Host, {
    props: { open },
    attachTo: document.body,
    global: { stubs: { transition: false } },
  })

describe('CollapseTransition', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe('with reduced motion', () => {
    beforeEach(() => mockReducedMotion(true))

    it('shows and hides the content without animating', async () => {
      const wrapper = mountHost()

      await wrapper.setProps({ open: true })
      await flushPromises()
      expect(wrapper.get('.panel').attributes('style')).toBeUndefined()

      await wrapper.setProps({ open: false })
      await flushPromises()
      expect(wrapper.find('.panel').exists()).toBe(false)
    })
  })

  describe('with motion', () => {
    beforeEach(() => mockReducedMotion(false))

    // A leaving element is no longer part of the component's vnode tree, so
    // `wrapper.find` can't see it; look it up in the DOM instead.
    const leavingPanel = (wrapper: ReturnType<typeof mountHost>) =>
      wrapper.element.parentElement!.querySelector('.panel')

    /** Mounts closed, opens, and lets the enter animation finish. */
    async function mountOpen() {
      const wrapper = mountHost()
      await wrapper.setProps({ open: true })
      endTransition(wrapper.get('.panel').element)
      await flushPromises()
      return wrapper
    }

    it('animates the height when entering, then cleans up its inline styles', async () => {
      const wrapper = mountHost()

      await wrapper.setProps({ open: true })
      const panel = wrapper.get('.panel')
      expect((panel.element as HTMLElement).style.transition).toContain('height')
      expect((panel.element as HTMLElement).style.overflow).toBe('hidden')

      endTransition(panel.element)

      expect(panel.attributes('style') ?? '').toBe('')
    })

    it('keeps the content until the leave animation has finished', async () => {
      const wrapper = await mountOpen()

      await wrapper.setProps({ open: false })
      const panel = leavingPanel(wrapper)
      expect(panel).not.toBeNull()

      endTransition(panel!)
      await flushPromises()

      expect(leavingPanel(wrapper)).toBeNull()
    })

    it('ignores transitions of other properties', async () => {
      const wrapper = await mountOpen()
      await wrapper.setProps({ open: false })

      endTransition(leavingPanel(wrapper)!, 'opacity')
      await flushPromises()

      expect(leavingPanel(wrapper)).not.toBeNull()
    })

    it('falls back to a timer if the transition event never fires', async () => {
      vi.useFakeTimers()
      const wrapper = await mountOpen()
      await wrapper.setProps({ open: false })
      expect(leavingPanel(wrapper)).not.toBeNull()

      await vi.advanceTimersByTimeAsync(400)
      await flushPromises()

      expect(leavingPanel(wrapper)).toBeNull()
    })
  })
})

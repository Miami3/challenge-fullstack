<script setup lang="ts">
const DURATION_MS = 250

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function animateHeight(el: Element, from: number, to: number, done: () => void) {
  const style = (el as HTMLElement).style
  if (reduceMotion()) return done()

  style.overflow = 'hidden'
  style.height = `${from}px`
  void (el as HTMLElement).offsetHeight // force reflow so the start height is applied
  style.transition = `height ${DURATION_MS}ms ease`
  style.height = `${to}px`

  const finish = () => {
    el.removeEventListener('transitionend', onEnd)
    clearTimeout(timer)
    style.height = style.overflow = style.transition = ''
    done()
  }
  const onEnd = (e: Event) => {
    if ((e as TransitionEvent).propertyName === 'height') finish()
  }
  const timer = setTimeout(finish, DURATION_MS + 50)
  el.addEventListener('transitionend', onEnd)
}

function onEnter(el: Element, done: () => void) {
  animateHeight(el, 0, el.scrollHeight, done)
}

function onLeave(el: Element, done: () => void) {
  animateHeight(el, (el as HTMLElement).offsetHeight, 0, done)
}
</script>

<template>
  <Transition :css="false" @enter="onEnter" @leave="onLeave">
    <slot />
  </Transition>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import type { ViewedImage } from '@/types/book'

/** Full-screen image viewer. Set the model to an image to open it, `null` to close. */
const image = defineModel<ViewedImage | null>({ required: true })

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const loading = ref(false)

watch(image, (value) => {
  loading.value = !!value
  if (value) dialog.value?.showModal()
  else dialog.value?.close()
})
</script>

<template>
  <dialog ref="dialog" class="viewer" @click="image = null" @close="image = null">
    <span v-if="image && loading" class="spinner" role="status" aria-label="Loading image" />
    <img
      v-if="image"
      :src="image.src"
      :alt="image.alt"
      :hidden="loading"
      @load="loading = false"
      @error="loading = false"
    />
  </dialog>
</template>

<style scoped>
.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid var(--color-backdrop-track);
  border-top-color: var(--color-on-dark);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation-duration: 3s;
  }
}

.viewer {
  width: 100vw;
  height: 100vh;
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  background: var(--color-backdrop);
  cursor: zoom-out;
}

.viewer[open] {
  display: grid;
  place-items: center;
}

.viewer img {
  max-width: 95vw;
  max-height: 95vh;
  object-fit: contain;
}
</style>

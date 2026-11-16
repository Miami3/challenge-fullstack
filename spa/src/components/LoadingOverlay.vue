<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <Transition name="fade">
    <div v-if="active" class="overlay" role="status" aria-label="Loading">
      <span class="spinner" />
    </div>
  </Transition>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  background: rgb(244 241 238 / 0.85);
}

.spinner {
  width: 56px;
  height: 56px;
  border: 5px solid rgb(0 0 0 / 0.1);
  border-top-color: #b5d58a;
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

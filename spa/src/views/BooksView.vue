<script setup lang="ts">
import { ref } from 'vue'
import BookList from '@/components/BookList.vue'
import ImageViewer from '@/components/ImageViewer.vue'
import LoadingOverlay from '@/components/LoadingOverlay.vue'
import PaginationNav from '@/components/PaginationNav.vue'
import { useBooks } from '@/composables/useBooks'
import { usePageParam } from '@/composables/usePageParam'
import type { ViewedImage } from '@/types/book'

const { page, replacePage } = usePageParam()
// e.g. a URL like ?page=999: show the last page instead of an empty list
const { books, total, lastPage, loading, error } = useBooks(page, {
  onOutOfRange: (last) => void replacePage(last),
})

const viewed = ref<ViewedImage | null>(null)
</script>

<template>
  <main class="card">
    <img class="logo" src="../assets/icons/logo.svg" alt="Vue logo" width="32" height="32" />
    <h1 class="title">Most popular Books of Stephen King</h1>
    <p v-if="error" role="alert" class="status">Failed to load books.</p>
    <BookList
      v-else-if="books.length"
      :books="books"
      :busy="loading"
      @view-cover="viewed = $event"
    />
    <!-- mounted once the total is known, so a deep-linked page is never clamped to 1 -->
    <PaginationNav
      v-if="total && page <= lastPage"
      v-model="page"
      :total="total"
      :disabled="loading"
    />
    <LoadingOverlay :active="loading" />
    <ImageViewer v-model="viewed" />
  </main>
</template>

<style scoped>
.card {
  position: relative;
  background: var(--color-surface);
  border-radius: 8px;
  padding: 2rem 1.5rem 1.5rem;
  color: var(--color-text);
}

.logo {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
}

.title {
  margin: 0 0 2rem;
  padding: 0 2.5rem 0 0.5rem;
  font-size: 1.75rem;
  font-weight: 700;
}

.status {
  padding: 1rem 0.5rem;
  color: var(--color-text-muted);
}
</style>

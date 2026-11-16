<script setup lang="ts">
import BookRow from '@/components/BookRow.vue'
import { useBookDescriptions } from '@/composables/useBookDescriptions'
import type { Book, ViewedImage } from '@/types/book'

defineProps<{
  books: Book[]
  /** The list is being refreshed. */
  busy?: boolean
}>()

defineEmits<{ 'view-cover': [image: ViewedImage] }>()

const { expandedId, loadingId, descriptions, toggle } = useBookDescriptions()
</script>

<template>
  <div class="book-list">
    <div class="columns" aria-hidden="true">
      <span class="title-col">Title</span>
      <span>Published</span>
      <span>Rating</span>
      <span>Buy on</span>
    </div>
    <ul class="books" :aria-busy="busy">
      <BookRow
        v-for="book in books"
        :key="book.id"
        :book="book"
        :expanded="expandedId === book.id"
        :loading="loadingId === book.id"
        :description="descriptions[book.id]"
        @toggle="toggle(book.id)"
        @view-cover="$emit('view-cover', $event)"
      />
    </ul>
  </div>
</template>

<style scoped>
/* column layout shared by the header and every BookRow */
.book-list {
  --books-columns: minmax(0, 1fr) 7rem 6rem 9rem;
  --books-gap: 0 0.5rem;
  --books-padding: 0.5rem;
}

.columns {
  display: grid;
  grid-template-columns: var(--books-columns);
  gap: var(--books-gap);
  padding: 0 var(--books-padding) 1.25rem;
  color: var(--color-text-muted);
  font-size: 1rem;
  letter-spacing: 0.02em;
  text-align: center;
  text-transform: uppercase;
}

.title-col {
  text-align: left;
}

.books {
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (max-width: 700px) {
  .book-list {
    --books-columns: 1fr;
    --books-gap: 0.75rem 0;
  }

  .columns {
    display: none;
  }
}
</style>

<script setup lang="ts">
import CollapseTransition from '@/components/CollapseTransition.vue'
import type { Book, BookDescription, ViewedImage } from '@/types/book'

defineProps<{
  book: Book
  expanded: boolean
  loading: boolean
  description?: BookDescription
}>()

defineEmits<{
  toggle: []
  'view-cover': [image: ViewedImage]
}>()
</script>

<template>
  <li class="book" :class="{ open: expanded }">
    <div class="row summary" @click="$emit('toggle')">
      <div class="title-col info">
        <button
          v-if="book.cover"
          type="button"
          class="cover-btn"
          :aria-label="`View cover of ${book.title}`"
          @click.stop="$emit('view-cover', { src: book.largeCover!, alt: book.title })"
        >
          <img :src="book.cover" :alt="book.title" width="67" height="100" />
        </button>
        <div v-else class="no-cover" aria-hidden="true" />
        <div>
          <button
            type="button"
            class="book-title"
            :aria-expanded="expanded"
            :aria-controls="`details-${book.id}`"
            @click.stop="$emit('toggle')"
          >
            {{ book.title }}
            <span
              v-if="loading"
              class="mini-spinner"
              role="status"
              aria-label="Loading description"
            />
            <span v-else class="chevron" aria-hidden="true">▾</span>
          </button>
          <div class="book-author">{{ book.authors }}</div>
        </div>
      </div>
      <div class="meta">
        <div class="published">
          <span class="label">Published: </span>{{ book.published || '—' }}
        </div>
        <div class="rating">
          <span class="label">Rating: </span>
          <img
            v-if="book.rating"
            class="star"
            src="../assets/icons/star.svg"
            alt="star"
            width="18"
            height="18"
          />
          {{ book.rating ? `${book.rating.toFixed(1)}/5` : '—' }}
        </div>
      </div>
      <div class="buy-links">
        <a
          v-for="link in book.buyLinks"
          :key="link.label"
          :href="link.href"
          target="_blank"
          rel="noopener noreferrer"
          class="buy"
          @click.stop
          >{{ link.label }}</a
        >
      </div>
    </div>
    <CollapseTransition>
      <div v-if="expanded" :id="`details-${book.id}`" class="details">
        <div class="details-body">
          <p v-if="description?.failed">Couldn't load the description.</p>
          <p v-else-if="description?.text" class="description">{{ description.text }}</p>
          <p v-else>No description available for this book.</p>
        </div>
      </div>
    </CollapseTransition>
  </li>
</template>

<style scoped>
.book:nth-child(odd) {
  background: var(--color-surface-alt);
}

.row {
  display: grid;
  grid-template-columns: var(--books-columns);
  align-items: center;
  gap: var(--books-gap);
  padding: 0 var(--books-padding);
  text-align: center;
  font-size: 1.125rem;
}

.title-col {
  text-align: left;
}

.summary {
  padding-block: 1rem;
  cursor: pointer;
}

.info {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.rating {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
}

.star {
  flex: none;
}

.meta {
  display: contents;
}

.buy-links {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.details-body {
  padding: 0 1.5rem 1.5rem var(--books-padding);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.description {
  white-space: pre-line;
}

.mini-spinner {
  display: inline-block;
  width: 0.8em;
  height: 0.8em;
  border: 2px solid var(--color-spinner-track);
  border-top-color: var(--color-accent);
  border-radius: 50%;
  vertical-align: -0.05em;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.chevron {
  display: inline-block;
  color: var(--color-text-faint);
  transition: transform 0.2s;
}

.open .chevron {
  transform: rotate(180deg);
}

.book-title {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.3;
}

.book-author {
  margin-top: 0.4rem;
  color: var(--color-text-muted);
}

.buy {
  padding: 0.1rem 0;
  color: var(--color-accent);
  text-decoration: none;
}

.buy:hover {
  text-decoration: underline;
}

.cover-btn {
  flex: none;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
  line-height: 0;
}

.cover-btn img {
  border-radius: 4px;
  object-fit: cover;
  background: var(--color-placeholder);
}

.no-cover {
  flex: none;
  width: 67px;
  height: 100px;
  border-radius: 4px;
  background: var(--color-placeholder);
}

.label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 700px) {
  .row {
    justify-items: start;
    text-align: left;
  }

  .summary {
    padding-block: 1.25rem;
  }

  .info {
    flex-direction: column;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
  }

  .label {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
    color: var(--color-text-muted);
  }

  .buy-links {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0 1rem;
  }
}
</style>

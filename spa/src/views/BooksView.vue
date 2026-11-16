<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useFetch } from '@vueuse/core'
import { bookSearchUrl, toBook } from '@/api/books'
import { useBookDescriptions } from '@/composables/useBookDescriptions'
import CollapseTransition from '@/components/CollapseTransition.vue'
import ImageViewer from '@/components/ImageViewer.vue'
import LoadingOverlay from '@/components/LoadingOverlay.vue'
import PaginationNav from '@/components/PaginationNav.vue'
import { preloadImages } from '@/utils/preloadImages'
import type { Book, OpenLibrarySearchResponse, ViewedImage } from '@/types/book'

const total = ref(0)
const page = ref(1)

const { data, isFetching, error, onFetchResponse } = useFetch(
  computed(() => bookSearchUrl(page.value)),
  { refetch: true },
).json<OpenLibrarySearchResponse>()

onFetchResponse(() => {
  total.value = data.value?.numFound ?? 0
})

// Books are only swapped in once their covers are loaded, so a page never appears half-rendered.
const books = shallowRef<Book[]>([])
const preloading = ref(false)
const loading = computed(() => isFetching.value || preloading.value)

watch(data, async (response) => {
  if (!response) return
  const next = response.docs.map(toBook)
  preloading.value = true
  await preloadImages(next.map((book) => book.cover))
  // ignore stale results if a newer response arrived meanwhile
  if (data.value !== response) return
  books.value = next
  preloading.value = false
})

const { expandedId, loadingId, descriptions, toggle } = useBookDescriptions()
const viewed = ref<ViewedImage | null>(null)
</script>

<template>
  <main class="card">
    <img class="logo" src="../assets/icons/logo.svg" alt="Vue logo" width="32" height="32" />
    <h1 class="title">Most popular Books of Stephen King</h1>
    <p v-if="error" role="alert" class="status">Failed to load books.</p>
    <template v-else-if="books.length">
      <div class="columns row" aria-hidden="true">
        <span class="title-col">Title</span>
        <span class="published">Published</span>
        <span>Rating</span>
        <span>Buy on</span>
      </div>
      <ul class="books" :aria-busy="loading">
        <li
          v-for="book in books"
          :key="book.id"
          class="book"
          :class="{ open: expandedId === book.id }"
        >
          <div class="row summary" @click="toggle(book.id)">
            <div class="title-col info">
              <button
                v-if="book.cover"
                type="button"
                class="cover-btn"
                :aria-label="`View cover of ${book.title}`"
                @click.stop="viewed = { src: book.largeCover!, alt: book.title }"
              >
                <img :src="book.cover" :alt="book.title" width="67" height="100" />
              </button>
              <div v-else class="no-cover" aria-hidden="true" />
              <div>
                <button
                  type="button"
                  class="book-title"
                  :aria-expanded="expandedId === book.id"
                  :aria-controls="`details-${book.id}`"
                  @click.stop="toggle(book.id)"
                >
                  {{ book.title }}
                  <span
                    v-if="loadingId === book.id"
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
            <div v-if="expandedId === book.id" :id="`details-${book.id}`" class="details">
              <div class="details-body">
                <p v-if="descriptions[book.id]?.failed">Couldn't load the description.</p>
                <p v-else-if="descriptions[book.id]?.text" class="description">
                  {{ descriptions[book.id]?.text }}
                </p>
                <p v-else>No description available for this book.</p>
              </div>
            </div>
          </CollapseTransition>
        </li>
      </ul>
    </template>
    <PaginationNav v-model="page" :total="total" :disabled="loading" />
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

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 7rem 6rem 9rem;
  align-items: center;
  gap: 0 0.5rem;
  padding: 0 0.5rem;
  text-align: center;
  font-size: 1.125rem;
}

.columns {
  padding-bottom: 1.25rem;
  color: var(--color-text-muted);
  font-size: 1rem;
  letter-spacing: 0.02em;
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

.book:nth-child(odd) {
  background: var(--color-surface-alt);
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
  padding: 0 1.5rem 1.5rem 0.5rem;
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
  .columns {
    display: none;
  }

  .row {
    grid-template-columns: 1fr;
    justify-items: start;
    gap: 0.75rem;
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

  .details-body {
    padding-left: 0.5rem;
  }
}
</style>

<script setup lang="ts">
import { useOffsetPagination } from '@vueuse/core'
import { PAGE_SIZE } from '@/api/config'

const props = defineProps<{
  total: number
  disabled?: boolean
}>()

const page = defineModel<number>({ required: true })

const { currentPage, pageCount, isFirstPage, isLastPage, prev, next } = useOffsetPagination({
  total: () => props.total,
  page,
  pageSize: PAGE_SIZE,
})
</script>

<template>
  <nav v-if="pageCount > 1" class="pager" aria-label="Pagination">
    <button
      type="button"
      class="arrow"
      aria-label="Previous page"
      :disabled="isFirstPage || disabled"
      @click="prev"
    >
      ‹
    </button>
    <span>Page {{ currentPage }} of {{ pageCount }}</span>
    <button
      type="button"
      class="arrow"
      aria-label="Next page"
      :disabled="isLastPage || disabled"
      @click="next"
    >
      ›
    </button>
  </nav>
</template>

<style scoped>
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  margin-top: 1.25rem;
  font-size: 1.125rem;
}

.arrow {
  border: 0;
  background: none;
  color: var(--color-control);
  font-size: 2rem;
  line-height: 1;
  cursor: pointer;
}

.arrow:disabled {
  color: var(--color-control-disabled);
  cursor: default;
}
</style>

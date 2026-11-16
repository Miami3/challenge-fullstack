import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** Reads a `?page=` value; anything that isn't a positive integer falls back to the first page. */
export function parsePage(value: unknown): number {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return 1
  const page = Number(raw)
  return Number.isSafeInteger(page) && page >= 1 ? page : 1
}

export function usePageParam() {
  const route = useRoute()
  const router = useRouter()

  const toQuery = (value: number) => ({
    ...route.query,
    page: value > 1 ? String(value) : undefined,
  })

  watch(
    () => route.query.page,
    (raw) => {
      const canonical = parsePage(raw)
      const expected = canonical > 1 ? String(canonical) : undefined
      if (raw !== expected) void router.replace({ query: toQuery(canonical) })
    },
    { immediate: true },
  )

  const page = computed({
    get: () => parsePage(route.query.page),
    set: (value: number) => {
      void router.push({ query: toQuery(value) })
    },
  })

  function replacePage(value: number) {
    return router.replace({ query: toQuery(value) })
  }

  return { page, replacePage }
}

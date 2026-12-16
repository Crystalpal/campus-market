import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useProductStore } from './product.js'

export const HISTORY_KEY = 'campus-market-history'
const MAX_VIEWED = 12
const MAX_SEARCHES = 6

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}')
    return {
      viewedIds: Array.isArray(raw.viewedIds)
        ? [...new Set(raw.viewedIds.filter((id) => typeof id === 'string'))].slice(0, MAX_VIEWED)
        : [],
      searches: Array.isArray(raw.searches)
        ? [
            ...new Set(
              raw.searches.filter((item) => typeof item === 'string' && item.trim().length > 0),
            ),
          ].slice(0, MAX_SEARCHES)
        : [],
    }
  } catch {
    return { viewedIds: [], searches: [] }
  }
}

export const useHistoryStore = defineStore('history', () => {
  const products = useProductStore()
  const initial = loadHistory()
  const viewedIds = ref(initial.viewedIds)
  const searches = ref(initial.searches)

  function persist() {
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({ viewedIds: viewedIds.value, searches: searches.value }),
      )
    } catch {
      /* 浏览历史属于增强体验，存储受限时静默降级即可。 */
    }
  }

  const viewedProducts = computed(() =>
    viewedIds.value.map((id) => products.getProductById(id)).filter(Boolean),
  )

  function recordView(id) {
    if (!id || !products.getProductById(id)) return
    viewedIds.value = [id, ...viewedIds.value.filter((item) => item !== id)].slice(0, MAX_VIEWED)
    persist()
  }

  function recordSearch(term) {
    const cleaned = String(term || '').trim()
    if (!cleaned || cleaned.length > 24) return
    searches.value = [cleaned, ...searches.value.filter((item) => item !== cleaned)].slice(
      0,
      MAX_SEARCHES,
    )
    persist()
  }

  function clearSearches() {
    searches.value = []
    persist()
  }

  function clearViewed() {
    viewedIds.value = []
    persist()
  }

  return {
    viewedIds,
    viewedProducts,
    searches,
    recordView,
    recordSearch,
    clearSearches,
    clearViewed,
  }
})

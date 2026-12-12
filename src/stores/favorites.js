import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useProductStore } from './product.js'
export const FAVORITES_KEY = 'campus-market-favorites'
export const useFavoritesStore = defineStore('favorites', () => {
  const products = useProductStore()
  const error = ref('')
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]')
      return Array.isArray(data)
        ? [...new Set(data.filter((id) => typeof id === 'string' && products.getProductById(id)))]
        : []
    } catch {
      return []
    }
  }
  const ids = ref(load())
  const items = computed(() => ids.value.map((id) => products.getProductById(id)).filter(Boolean))
  function has(id) {
    return ids.value.includes(id)
  }
  function save() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids.value))
      error.value = ''
    } catch {
      error.value = '收藏仅在本次访问中有效，请允许浏览器存储或释放空间后重试。'
    }
  }
  function toggle(id) {
    if (!products.getProductById(id)) return
    if (has(id)) ids.value = ids.value.filter((value) => value !== id)
    else ids.value.unshift(id)
    save()
  }
  return { ids, items, has, toggle, error, save }
})

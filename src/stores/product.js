import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { CURRENT_USER_ID, mockProducts } from '../data/mockProducts.js'
import { validateProductInput } from '../utils/product.js'

export const STORAGE_KEY = 'campus-market-products'
const editableFields = [
  'title',
  'price',
  'category',
  'condition',
  'description',
  'image',
  'contact',
  'pickupLocation',
]
const storageWarning =
  '浏览器未能保存数据，本次修改仅在当前页面有效。请释放浏览器存储空间或允许网站存储后重试。'

export function uniqueId(products, source = globalThis.crypto) {
  for (let attempt = 0; attempt < 5; attempt++) {
    let uuid
    try {
      uuid = source?.randomUUID?.()
    } catch {
      /* Try the byte API below. */
    }
    if (!uuid) {
      try {
        const bytes = source.getRandomValues(new Uint8Array(16))
        bytes[6] = (bytes[6] & 15) | 64
        bytes[8] = (bytes[8] & 63) | 128
        uuid = Array.from(
          bytes,
          (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0'),
        ).join('')
      } catch {
        break
      }
    }
    if (!products.some((item) => item.id === 'product_' + uuid)) return uuid
  }
  throw new Error('无法生成商品编号，请更换浏览器或使用 HTTPS 后重试')
}

function loadProducts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return mockProducts.map((item) => ({ ...item }))
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved)) throw new Error('Invalid stored data')
    const ids = new Set()
    const valid = saved.flatMap((item) => {
      try {
        if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return []
        if (typeof item.ownerId !== 'string' || !item.ownerId.trim()) return []
        if (!['available', 'sold'].includes(item.status)) return []
        if (typeof item.createdAt !== 'string' || Number.isNaN(Date.parse(item.createdAt)))
          return []
        const product = {
          ...validateProductInput(item),
          id: item.id,
          ownerId: item.ownerId,
          status: item.status,
          createdAt: item.createdAt,
        }
        // 兼容 dev 早期版本中不存在的教材图片。
        if (product.image === '/images/book.jpg')
          product.image = `${import.meta.env.BASE_URL}images/book.svg`
        ids.add(item.id)
        return [product]
      } catch {
        return []
      }
    })
    // [] 是有效空列表；全部损坏的数据才回退到 Mock。
    if (saved.length > 0 && valid.length === 0) return mockProducts.map((item) => ({ ...item }))
    return valid
  } catch {
    return mockProducts.map((item) => ({ ...item }))
  }
}

export const useProductStore = defineStore('product', () => {
  const products = ref(loadProducts())
  const persistenceError = ref('')

  function saveProducts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products.value))
      persistenceError.value = ''
      return true
    } catch {
      persistenceError.value = storageWarning
      return false
    }
  }

  watch(products, saveProducts, { deep: true, flush: 'sync', immediate: true })

  function getProductById(id) {
    return products.value.find((product) => product.id === id)
  }

  function addProduct(input) {
    const fields = validateProductInput(input)
    const newProduct = {
      ...fields,
      id: `product_${uniqueId(products.value)}`,
      ownerId: CURRENT_USER_ID,
      status: 'available',
      createdAt: new Date().toISOString(),
    }
    products.value.unshift(newProduct)
    return getProductById(newProduct.id)
  }

  function updateProduct(id, data) {
    const product = getProductById(id)
    if (!product) return undefined
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('商品数据格式不正确')
    const candidate = { ...product }
    for (const field of editableFields) {
      if (Object.hasOwn(data, field)) candidate[field] = data[field]
    }
    Object.assign(product, validateProductInput(candidate))
    return product
  }

  function markAsSold(id) {
    const product = getProductById(id)
    if (!product) return undefined
    product.status = 'sold'
    return product
  }

  function relistProduct(id) {
    const item = getProductById(id)
    if (item?.ownerId !== CURRENT_USER_ID || item.status !== 'sold') return
    item.status = 'available'
    return item
  }
  function getProductsByOwner(ownerId) {
    return products.value.filter((product) => product.ownerId === ownerId)
  }

  return {
    products,
    currentUserId: CURRENT_USER_ID,
    persistenceError,
    saveProducts,
    getProductById,
    addProduct,
    updateProduct,
    markAsSold,
    relistProduct,
    getProductsByOwner,
  }
})

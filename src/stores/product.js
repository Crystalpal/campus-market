import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'campus-market-products'
const CURRENT_USER_ID = 'user_001'

const mockProducts = [
  {
    id: 'product_001',
    title: '二手数据结构教材',
    price: 25,
    category: '教材书籍',
    condition: '九成新',
    description: '教材保存完好，无明显笔记。',
    image: '/images/book.jpg',
    contact: 'demo_seller',
    pickupLocation: '学校图书馆门口',
    ownerId: CURRENT_USER_ID,
    status: 'available',
    createdAt: '2026-11-14T10:00:00',
  },
]

function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(saved)) {
      return saved
    }
  } catch {
    // 保存的数据无法读取时，使用初始商品。
  }

  return mockProducts.map((product) => ({ ...product }))
}

export const useProductStore = defineStore('product', () => {
  const products = ref(loadProducts())

  watch(
    products,
    (items) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    },
    { deep: true, flush: 'sync' },
  )

  function getProductById(id) {
    return products.value.find((product) => product.id === id)
  }

  function addProduct(product) {
    const newProduct = {
      ...product,
      id: `product_${crypto.randomUUID()}`,
      price: Number(product.price),
      ownerId: CURRENT_USER_ID,
      status: 'available',
      createdAt: new Date().toISOString(),
    }

    products.value.unshift(newProduct)
    return newProduct
  }

  function updateProduct(id, data) {
    const product = getProductById(id)
    if (!product) return undefined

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

    for (const field of editableFields) {
      if (Object.hasOwn(data, field)) {
        product[field] = field === 'price' ? Number(data[field]) : data[field]
      }
    }

    return product
  }

  function markAsSold(id) {
    const product = getProductById(id)
    if (!product) return undefined

    product.status = 'sold'
    return product
  }

  function getProductsByOwner(ownerId) {
    return products.value.filter((product) => product.ownerId === ownerId)
  }

  return {
    products,
    currentUserId: CURRENT_USER_ID,
    getProductById,
    addProduct,
    updateProduct,
    markAsSold,
    getProductsByOwner,
  }
})
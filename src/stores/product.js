import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { CURRENT_USER_ID, CURRENT_USER_PROFILE, mockProducts } from '../data/mockProducts.js'
import { PRODUCT_STATUSES, validateProductInput } from '../utils/product.js'
import { writeStorageEntries } from '../utils/storage.js'

export const STORAGE_KEY = 'campus-market-products'
export const DATA_VERSION_KEY = 'campus-market-data-version'
export const RECOVERY_KEY = 'campus-market-products-recovery'
export const CURRENT_DATA_VERSION = 'v3'

const editableFields = [
  'title',
  'price',
  'originalPrice',
  'category',
  'condition',
  'description',
  'image',
  'images',
  'contact',
  'pickupLocation',
  'campusZone',
  'negotiable',
  'sellReason',
  'usageDetail',
  'tags',
]

const storageWarning =
  '浏览器未能保存数据，本次修改仅在当前页面有效。请释放浏览器存储空间或允许网站存储后重试。'

const base = import.meta.env.BASE_URL
const LEGACY_IMAGE_MAP = {
  '/images/book.jpg': `${base}images/products/p01-book.webp`,
  '/images/book.svg': `${base}images/products/p01-book.webp`,
  '/images/lamp.svg': `${base}images/products/p02-lamp.webp`,
  '/images/headphones.svg': `${base}images/products/p03-headphones.webp`,
  '/images/keyboard.svg': `${base}images/products/p04-keyboard.webp`,
  '/images/racket.svg': `${base}images/products/p05-racket.webp`,
  '/images/bike.svg': `${base}images/products/p06-bike.webp`,
  [`${base}images/products/p02-lamp-2.webp`]: `${base}images/products/p02-lamp.webp`,
  [`${base}images/products/p03-headphones-2.webp`]: `${base}images/products/p03-headphones.webp`,
  [`${base}images/products/p06-bike-2.webp`]: `${base}images/products/p06-bike.webp`,
  [`${base}images/products/p11-foldbike-2.webp`]: `${base}images/products/p11-foldbike.webp`,
  [`${base}images/products/p25-monitor-2.webp`]: `${base}images/products/p25-monitor.webp`,
}

const seedById = new Map(mockProducts.map((item) => [item.id, item]))

function cloneProduct(item) {
  return {
    ...item,
    images: Array.isArray(item.images) ? [...item.images] : [item.image],
    tags: Array.isArray(item.tags) ? [...item.tags] : [],
  }
}

export function createDemoProducts() {
  return mockProducts.map(cloneProduct)
}

function upgradeLegacyImagePath(src) {
  if (typeof src !== 'string') return src
  return LEGACY_IMAGE_MAP[src] || src
}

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

function hydrateRecord(item) {
  const seed = seedById.get(item.id)
  const migratedImage = upgradeLegacyImagePath(item.image)
  const rawImages = Array.isArray(item.images)
    ? [...new Set(item.images.map(upgradeLegacyImagePath))]
    : seed && migratedImage === seed.image
      ? [...seed.images]
      : migratedImage
        ? [migratedImage]
        : []

  const enriched = {
    ...item,
    image: migratedImage,
    images: rawImages,
    originalPrice:
      item.originalPrice !== undefined ? item.originalPrice : (seed?.originalPrice ?? null),
    negotiable: item.negotiable !== undefined ? item.negotiable : (seed?.negotiable ?? false),
    campusZone: item.campusZone || seed?.campusZone || '',
    sellReason: item.sellReason !== undefined ? item.sellReason : (seed?.sellReason ?? ''),
    usageDetail: item.usageDetail !== undefined ? item.usageDetail : (seed?.usageDetail ?? ''),
    sellerName:
      item.sellerName ||
      seed?.sellerName ||
      (item.ownerId === CURRENT_USER_ID ? CURRENT_USER_PROFILE.name : '同校同学'),
    sellerDept:
      item.sellerDept ||
      seed?.sellerDept ||
      (item.ownerId === CURRENT_USER_ID ? CURRENT_USER_PROFILE.dept : '校园演示卖家'),
    tags: Array.isArray(item.tags) ? item.tags : seed?.tags ? [...seed.tags] : [],
  }

  return {
    ...validateProductInput(enriched),
    id: item.id,
    ownerId: item.ownerId,
    status: item.status,
    createdAt: item.createdAt,
  }
}

function loadProductsState() {
  let raw
  try {
    raw = localStorage.getItem(STORAGE_KEY)
    const savedVersion = localStorage.getItem(DATA_VERSION_KEY)
    if (raw === null) {
      return {
        items: mockProducts.map(cloneProduct),
        legacyNotice: false,
        version: CURRENT_DATA_VERSION,
      }
    }
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved)) throw new Error('Invalid stored data')
    const ids = new Set()
    const valid = saved.flatMap((item) => {
      try {
        if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return []
        if (typeof item.ownerId !== 'string' || !item.ownerId.trim()) return []
        if (!PRODUCT_STATUSES.includes(item.status)) return []
        if (typeof item.createdAt !== 'string' || Number.isNaN(Date.parse(item.createdAt)))
          return []
        const product = hydrateRecord(item)
        ids.add(item.id)
        return [product]
      } catch {
        return []
      }
    })
    // [] 是有效空列表；全部损坏的数据才回退到 Mock。
    if (saved.length > 0 && valid.length === 0) {
      return {
        items: mockProducts.map(cloneProduct),
        legacyNotice: false,
        version: CURRENT_DATA_VERSION,
        recoveryRaw: raw,
      }
    }
    const hasLegacySeeds =
      savedVersion !== CURRENT_DATA_VERSION &&
      valid.some((item) => /^product_00[1-6]$/.test(item.id)) &&
      mockProducts.some((item) => !ids.has(item.id))
    return {
      items: valid,
      legacyNotice: hasLegacySeeds,
      version: savedVersion || 'v2',
      recoveryRaw: valid.length !== saved.length ? raw : undefined,
    }
  } catch {
    return {
      items: mockProducts.map(cloneProduct),
      legacyNotice: false,
      version: CURRENT_DATA_VERSION,
      recoveryRaw: raw,
    }
  }
}

export const useProductStore = defineStore('product', () => {
  const initial = loadProductsState()
  const products = ref(initial.items)
  const persistenceError = ref('')
  const hasLegacyCatalogNotice = ref(initial.legacyNotice)
  const dataVersion = ref(initial.version)
  let recoveryRaw = initial.recoveryRaw

  function saveProducts() {
    try {
      if (recoveryRaw != null) {
        const existing = localStorage.getItem(RECOVERY_KEY)
        const key =
          existing && existing !== recoveryRaw ? `${RECOVERY_KEY}-${Date.now()}` : RECOVERY_KEY
        localStorage.setItem(key, recoveryRaw)
        recoveryRaw = null
      }
      const entries = [[STORAGE_KEY, JSON.stringify(products.value)]]
      if (!hasLegacyCatalogNotice.value) {
        entries.push([DATA_VERSION_KEY, CURRENT_DATA_VERSION])
      }
      writeStorageEntries(entries)
      if (!hasLegacyCatalogNotice.value) {
        dataVersion.value = CURRENT_DATA_VERSION
      }
      persistenceError.value = ''
      return true
    } catch {
      persistenceError.value = storageWarning
      return false
    }
  }

  let applyingReset = false
  watch(products, () => !applyingReset && saveProducts(), {
    deep: true,
    flush: 'sync',
    immediate: true,
  })

  function getProductById(id) {
    return products.value.find((product) => product.id === id)
  }

  function addProduct(input) {
    const fields = validateProductInput({
      sellerName: CURRENT_USER_PROFILE.name,
      sellerDept: CURRENT_USER_PROFILE.dept,
      ...input,
    })
    const newProduct = {
      ...fields,
      id: `product_${uniqueId(products.value)}`,
      ownerId: CURRENT_USER_ID,
      sellerName: fields.sellerName || CURRENT_USER_PROFILE.name,
      sellerDept: fields.sellerDept || CURRENT_USER_PROFILE.dept,
      status: 'available',
      createdAt: new Date().toISOString(),
    }
    products.value.unshift(newProduct)
    return getProductById(newProduct.id)
  }

  function updateProduct(id, data) {
    const product = getProductById(id)
    if (!product || product.ownerId !== CURRENT_USER_ID) return undefined
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('商品数据格式不正确')
    const candidate = cloneProduct(product)
    const hasExplicitImages = Object.hasOwn(data, 'images')
    for (const field of editableFields) {
      if (Object.hasOwn(data, field)) candidate[field] = data[field]
    }
    if (Object.hasOwn(data, 'image') && !hasExplicitImages) {
      const nextImg = typeof data.image === 'string' ? data.image.trim() : data.image
      candidate.images = nextImg
        ? [nextImg, ...candidate.images.slice(1).filter((s) => s !== nextImg)]
        : []
    }
    Object.assign(product, validateProductInput(candidate))
    return product
  }

  function reserveProduct(id) {
    const item = getProductById(id)
    if (item?.ownerId !== CURRENT_USER_ID || item.status !== 'available') return undefined
    item.status = 'reserved'
    return item
  }

  function cancelReserve(id) {
    const item = getProductById(id)
    if (item?.ownerId !== CURRENT_USER_ID || item.status !== 'reserved') return undefined
    item.status = 'available'
    return item
  }

  function markAsSold(id) {
    const product = getProductById(id)
    if (
      !product ||
      product.ownerId !== CURRENT_USER_ID ||
      !['available', 'reserved'].includes(product.status)
    )
      return undefined
    product.status = 'sold'
    return product
  }

  function relistProduct(id) {
    const item = getProductById(id)
    if (item?.ownerId !== CURRENT_USER_ID || item.status !== 'sold') return undefined
    item.status = 'available'
    return item
  }

  function getProductsByOwner(ownerId) {
    return products.value.filter((product) => product.ownerId === ownerId)
  }

  function upgradeCatalogPreserveMine() {
    const existingIds = new Set(products.value.map((item) => item.id))
    const additions = mockProducts.filter((item) => !existingIds.has(item.id)).map(cloneProduct)
    hasLegacyCatalogNotice.value = false
    dataVersion.value = CURRENT_DATA_VERSION
    if (additions.length) {
      products.value.push(...additions)
    } else {
      saveProducts()
    }
    return additions.length
  }

  function dismissLegacyNotice() {
    hasLegacyCatalogNotice.value = false
    dataVersion.value = CURRENT_DATA_VERSION
    saveProducts()
  }

  function resetDemoData({ alreadySaved = false } = {}) {
    hasLegacyCatalogNotice.value = false
    dataVersion.value = CURRENT_DATA_VERSION
    applyingReset = alreadySaved
    try {
      products.value = createDemoProducts()
      if (alreadySaved) persistenceError.value = ''
    } finally {
      applyingReset = false
    }
  }

  return {
    products,
    currentUserId: CURRENT_USER_ID,
    currentUserProfile: CURRENT_USER_PROFILE,
    persistenceError,
    hasLegacyCatalogNotice,
    dataVersion,
    saveProducts,
    getProductById,
    addProduct,
    updateProduct,
    reserveProduct,
    cancelReserve,
    markAsSold,
    relistProduct,
    getProductsByOwner,
    upgradeCatalogPreserveMine,
    dismissLegacyNotice,
    resetDemoData,
  }
})

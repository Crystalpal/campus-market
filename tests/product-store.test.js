import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { existsSync } from 'node:fs'
import { createServer } from 'vite'
import { createPinia } from 'pinia'
import { computed } from 'vue'

let server
let useProductStore
let STORAGE_KEY
let mockProducts
let memory
const stores = []
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
const makeStore = () => {
  const store = useProductStore(createPinia())
  stores.push(store)
  return store
}
const input = () => ({
  title: '新发布的教材',
  price: '19.50',
  category: '教材书籍',
  condition: '九成新',
  description: '测试商品描述',
  image: '',
  contact: 'demo_test',
  pickupLocation: '图书馆门口',
})

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  })
  ;({ useProductStore, STORAGE_KEY } = await server.ssrLoadModule('/src/stores/product.js'))
  ;({ mockProducts } = await server.ssrLoadModule('/src/data/mockProducts.js'))
})
beforeEach(() => {
  memory = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, String(value)),
      removeItem: (key) => memory.delete(key),
    },
  })
})
afterEach(() => {
  stores.splice(0).forEach((store) => store.$dispose())
})
after(async () => {
  await server?.close()
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else delete globalThis.localStorage
})

test('首次加载包含六件商品、多种状态、多个卖家和完整本地图片', () => {
  const store = makeStore()
  assert.equal(store.products.length, 6)
  assert.deepEqual(
    new Set(store.products.map((item) => item.status)),
    new Set(['available', 'sold']),
  )
  assert.equal(store.getProductsByOwner(store.currentUserId).length, 3)
  for (const item of store.products) {
    assert.equal(typeof item.price, 'number')
    assert.ok(existsSync(`public${item.image}`), `missing ${item.image}`)
  }
  assert.deepEqual(JSON.parse(memory.get(STORAGE_KEY)), mockProducts)
})

test('发布、修改、已售同步到查询和派生列表，刷新后保持一致', () => {
  const store = makeStore()
  const mine = computed(() => store.getProductsByOwner(store.currentUserId))
  const product = store.addProduct({ ...input(), id: 'forged', ownerId: 'forged', status: 'sold' })
  assert.equal(product.price, 19.5)
  assert.equal(product.status, 'available')
  assert.equal(product.ownerId, store.currentUserId)
  assert.notEqual(product.id, 'forged')
  assert.equal(mine.value.length, 4)
  store.updateProduct(product.id, {
    title: '修改后的教材',
    price: '28',
    ownerId: 'forged',
    status: 'sold',
    id: 'forged',
    createdAt: 'forged',
  })
  assert.equal(store.getProductById(product.id).title, '修改后的教材')
  assert.equal(mine.value.find((item) => item.id === product.id).price, 28)
  assert.equal(product.status, 'available')
  assert.equal(product.ownerId, store.currentUserId)
  assert.ok(!Number.isNaN(Date.parse(product.createdAt)))
  store.markAsSold(product.id)
  assert.equal(mine.value.find((item) => item.id === product.id).status, 'sold')
  const reloaded = makeStore()
  assert.equal(reloaded.getProductById(product.id).status, 'sold')
  assert.equal(reloaded.getProductById(product.id).price, 28)
  assert.equal(reloaded.getProductById(product.id).title, '修改后的教材')
})

test('拒绝空白、负数、无穷大等非法价格，更新失败不产生部分修改', () => {
  const store = makeStore()
  const product = store.products[0]
  for (const price of ['', '   ', -1, Infinity, NaN, null, true, 'abc']) {
    const previous = JSON.stringify(store.products)
    assert.throws(() => store.addProduct({ ...input(), price }), /价格/)
    assert.throws(() => store.updateProduct(product.id, { title: '不能被保存', price }), /价格/)
    assert.equal(JSON.stringify(store.products), previous)
  }
  assert.equal(store.addProduct({ ...input(), price: 0 }).price, 0)
})

test('必填字段校验、图片默认值和未知商品返回约定', () => {
  const store = makeStore()
  assert.throws(() => store.addProduct({ ...input(), title: ' ' }), /请填写/)
  assert.throws(() => store.updateProduct(store.products[0].id, null), /格式/)
  assert.ok(store.addProduct(input()).image.endsWith('/images/placeholder.svg'))
  const before = JSON.stringify(store.products)
  assert.equal(store.getProductById('missing'), undefined)
  assert.equal(store.updateProduct('missing', {}), undefined)
  assert.equal(store.markAsSold('missing'), undefined)
  assert.equal(JSON.stringify(store.products), before)
})

test('保存的空数组保持为空，不能在刷新后重新灌入 Mock', () => {
  memory.set(STORAGE_KEY, '[]')
  assert.deepEqual(makeStore().products, [])
})

test('非法 JSON、错误顶层类型、全部无效的记录安全回退', () => {
  for (const saved of ['not json', '{}', '[null, {"price": "broken"}]']) {
    memory.set(STORAGE_KEY, saved)
    assert.equal(makeStore().products.length, 6)
  }
})

test('混合旧记录会转换价格、迁移图片并剔除损坏和重复记录', () => {
  const good = { ...mockProducts[0], price: '25', image: '/images/book.jpg' }
  memory.set(
    STORAGE_KEY,
    JSON.stringify([good, null, { ...good }, { ...good, id: 'bad', status: 'invalid' }]),
  )
  const store = makeStore()
  assert.equal(store.products.length, 1)
  assert.equal(store.products[0].price, 25)
  assert.equal(store.products[0].image, '/images/book.svg')
})

test('存储配额不足时继续当前会话、提示未保存，并支持重试', () => {
  const store = makeStore()
  const saved = memory.get(STORAGE_KEY)
  localStorage.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  const product = store.addProduct(input())
  assert.ok(store.persistenceError.includes('未能保存'))
  assert.equal(memory.get(STORAGE_KEY), saved)
  assert.equal(store.getProductById(product.id).title, input().title)
  localStorage.setItem = (key, value) => memory.set(key, String(value))
  assert.equal(store.saveProducts(), true)
  assert.equal(store.persistenceError, '')
  assert.equal(makeStore().getProductById(product.id).title, input().title)
})

test('浏览器禁止访问 localStorage 时页面仍可初始化和操作', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('SecurityError')
    },
  })
  const store = makeStore()
  assert.equal(store.products.length, 6)
  assert.ok(store.persistenceError)
  assert.equal(store.addProduct(input()).status, 'available')
})

test('原生 UUID、冲突重试、普通 HTTP 与异常', async () => {
  const { uniqueId } = await server.ssrLoadModule('/src/stores/product.js')
  const queue = ['existing', 'new']
  assert.equal(uniqueId([{ id: 'product_existing' }], { randomUUID: () => queue.shift() }), 'new')
  assert.match(
    uniqueId([], { getRandomValues: (a) => a.fill(255) }),
    /^ffffffff-ffff-4fff-bfff-ffffffffffff$/,
  )
  assert.throws(() => uniqueId([], {}), /商品编号/)
  assert.throws(
    () => uniqueId([{ id: 'product_taken' }], { randomUUID: () => 'taken' }),
    /商品编号/,
  )
})
test('仅本人已售商品可上架且其他字段和持久化保持', () => {
  const store = makeStore()
  const product = store.getProductById('product_005')
  const expected = { ...product, status: 'available' }
  assert.equal(store.relistProduct('product_006'), undefined)
  assert.deepEqual(store.relistProduct(product.id), expected)
  assert.equal(store.relistProduct(product.id), undefined)
  assert.deepEqual(makeStore().getProductById(product.id), expected)
})
test('收藏去重、无效 ID、最新价格和存储错误', async () => {
  const { useFavoritesStore, FAVORITES_KEY } = await server.ssrLoadModule(
    '/src/stores/favorites.js',
  )
  memory.set(FAVORITES_KEY, '{')
  assert.equal(useFavoritesStore(createPinia()).items.length, 0)
  memory.set(FAVORITES_KEY, JSON.stringify(['product_001', 'product_001', 'missing']))
  const pinia = createPinia()
  const fav = useFavoritesStore(pinia)
  assert.equal(fav.items.length, 1)
  useProductStore(pinia).updateProduct('product_001', { price: 88 })
  assert.equal(fav.items[0].price, 88)
  fav.toggle('product_001')
  assert.equal(memory.get(FAVORITES_KEY), '[]')
  localStorage.setItem = () => {
    throw Error()
  }
  fav.toggle('product_001')
  assert.ok(fav.error)
})

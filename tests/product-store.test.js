import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { existsSync } from 'node:fs'
import { createServer } from 'vite'
import { createPinia } from 'pinia'
import { computed } from 'vue'

let server
let useProductStore
let STORAGE_KEY
let DATA_VERSION_KEY
let mockProducts
let memory
const stores = []
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
const makeStore = (pinia = createPinia()) => {
  const store = useProductStore(pinia)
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
  ;({ useProductStore, STORAGE_KEY, DATA_VERSION_KEY } =
    await server.ssrLoadModule('/src/stores/product.js'))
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

test('首次加载包含 30 件校园演示商品、三种交易状态、多位卖家与完整本地图片', () => {
  const store = makeStore()
  assert.equal(store.products.length, 30)
  assert.deepEqual(
    new Set(store.products.map((item) => item.status)),
    new Set(['available', 'reserved', 'sold']),
  )
  assert.equal(store.getProductsByOwner(store.currentUserId).length, 5)
  for (const item of store.products) {
    assert.equal(typeof item.price, 'number')
    assert.ok(existsSync(`public${item.image}`), `missing ${item.image}`)
    assert.ok(Array.isArray(item.images) && item.images.length >= 1)
    for (const src of item.images) {
      assert.ok(existsSync(`public${src}`), `missing gallery image ${src}`)
    }
  }
  assert.equal(JSON.parse(memory.get(STORAGE_KEY)).length, mockProducts.length)
  assert.equal(memory.get(DATA_VERSION_KEY), 'v3')
})

test('发布、修改、已售同步到查询和派生列表，刷新后保持一致', () => {
  const store = makeStore()
  const mine = computed(() => store.getProductsByOwner(store.currentUserId))
  const product = store.addProduct({ ...input(), id: 'forged', ownerId: 'forged', status: 'sold' })
  assert.equal(product.price, 19.5)
  assert.equal(product.status, 'available')
  assert.equal(product.ownerId, store.currentUserId)
  assert.notEqual(product.id, 'forged')
  assert.equal(mine.value.length, 6)
  store.updateProduct(product.id, {
    title: '修改后的教材',
    price: '28',
    negotiable: true,
    ownerId: 'forged',
    status: 'sold',
    id: 'forged',
    createdAt: 'forged',
  })
  assert.equal(store.getProductById(product.id).title, '修改后的教材')
  assert.equal(mine.value.find((item) => item.id === product.id).price, 28)
  assert.equal(product.negotiable, true)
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
  assert.equal(store.reserveProduct('missing'), undefined)
  assert.equal(store.cancelReserve('missing'), undefined)
  assert.equal(JSON.stringify(store.products), before)
})

test('保存的空数组保持为空，不能在刷新后重新灌入 Mock', () => {
  memory.set(STORAGE_KEY, '[]')
  assert.deepEqual(makeStore().products, [])
})

test('非法 JSON、错误顶层类型、全部无效的记录安全回退', () => {
  for (const saved of ['not json', '{}', '[null, {"price": "broken"}]']) {
    memory.set(STORAGE_KEY, saved)
    assert.equal(makeStore().products.length, 30)
  }
})

test('混合旧版记录会转换价格、迁移旧图、补全片区并保留用户修改', () => {
  const good = {
    id: 'product_001',
    title: '我改过的教材标题',
    price: '25',
    category: '教材书籍',
    condition: '九成新',
    description: '旧版结构记录',
    image: '/images/book.jpg',
    contact: 'demo_seller_001',
    pickupLocation: '学校图书馆门口',
    ownerId: 'user_001',
    status: 'available',
    createdAt: '2026-11-14T10:00:00+08:00',
  }
  memory.set(
    STORAGE_KEY,
    JSON.stringify([good, null, { ...good }, { ...good, id: 'bad', status: 'invalid' }]),
  )
  const store = makeStore()
  assert.equal(store.products.length, 1)
  assert.equal(store.products[0].price, 25)
  assert.equal(store.products[0].image, '/images/products/p01-book.webp')
  assert.equal(store.products[0].campusZone, '图书馆片区')
  assert.equal(store.hasLegacyCatalogNotice, true)

  const added = store.upgradeCatalogPreserveMine()
  assert.equal(added, 29)
  assert.equal(store.products.length, 30)
  assert.equal(store.getProductById('product_001').title, '我改过的教材标题')
  assert.equal(store.hasLegacyCatalogNotice, false)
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
  assert.equal(store.products.length, 30)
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

test('仅本人商品支持预留、取消预留和已售重新上架且持久化一致', () => {
  const store = makeStore()
  // 非本人商品禁止预留和重新上架
  assert.equal(store.reserveProduct('product_003'), undefined)
  assert.equal(store.relistProduct('product_006'), undefined)

  // 本人在售 -> 预留 -> 取消预留
  const item1 = store.getProductById('product_001')
  assert.equal(store.reserveProduct(item1.id).status, 'reserved')
  assert.equal(store.reserveProduct(item1.id), undefined)
  assert.equal(makeStore().getProductById(item1.id).status, 'reserved')
  assert.equal(store.cancelReserve(item1.id).status, 'available')
  assert.equal(store.cancelReserve(item1.id), undefined)

  // 本人已售 -> 重新上架
  const product = store.getProductById('product_005')
  const expected = { ...product, status: 'available' }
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

test('站内咨询会话创建、模拟回复、约定面交、未读数与持久化', async () => {
  const { useMessagesStore, MESSAGES_KEY } = await server.ssrLoadModule('/src/stores/messages.js')
  const pinia = createPinia()
  const products = useProductStore(pinia)
  const messages = useMessagesStore(pinia)

  assert.equal(messages.totalUnread, 1)
  messages.markThreadRead('thread_product_004')
  assert.equal(messages.totalUnread, 0)

  const target = products.getProductById('product_003')
  const thread = messages.openOrCreateThread(target)
  assert.equal(thread.productId, 'product_003')
  assert.equal(messages.sendMessage(thread.id, '可以小刀吗？'), true)
  assert.ok(thread.messages.some((m) => m.sender === 'buyer' && m.text.includes('小刀')))
  assert.ok(thread.messages.some((m) => m.sender === 'seller-demo' && m.text.includes('模拟')))

  assert.equal(
    messages.sendMeetupProposal(thread.id, {
      location: '教学楼大厅',
      timeSlot: '今天 18:10（晚饭后）',
      note: '现场试听',
    }),
    true,
  )
  assert.equal(thread.meetupProposal.location, '教学楼大厅')

  const reloaded = useMessagesStore(createPinia())
  assert.ok(reloaded.getThreadByProductId('product_003').meetupProposal)
  assert.ok(memory.get(MESSAGES_KEY).includes('教学楼大厅'))
})

test('浏览历史与最近搜索去重、上限及持久化', async () => {
  const { useHistoryStore } = await server.ssrLoadModule('/src/stores/history.js')
  const pinia = createPinia()
  useProductStore(pinia)
  const history = useHistoryStore(pinia)

  history.recordView('product_001')
  history.recordView('product_002')
  history.recordView('product_001')
  assert.deepEqual(history.viewedIds, ['product_001', 'product_002'])
  assert.equal(history.viewedProducts.length, 2)

  history.recordSearch('键盘')
  history.recordSearch('台灯')
  history.recordSearch('键盘')
  assert.deepEqual(history.searches, ['键盘', '台灯'])

  const reloadedPinia = createPinia()
  useProductStore(reloadedPinia)
  const reloaded = useHistoryStore(reloadedPinia)
  assert.deepEqual(reloaded.viewedIds, ['product_001', 'product_002'])
  assert.deepEqual(reloaded.searches, ['键盘', '台灯'])
})

test('迁移保留已修改的价格、图片、状态和额外商品，重复补充不覆盖', () => {
  const legacy = {
    ...mockProducts[0],
    title: '修改过的教材',
    price: 7,
    description: '保留描述',
    image: 'data:image/png;base64,AAAA',
    status: 'sold',
  }
  delete legacy.images
  const extra = Array.from({ length: 12 }, (_, i) => ({ ...legacy, id: `custom_${i}` }))
  memory.set(STORAGE_KEY, JSON.stringify([legacy, ...extra]))
  const store = makeStore()
  assert.equal(store.hasLegacyCatalogNotice, true)
  assert.equal(store.upgradeCatalogPreserveMine(), 29)
  assert.equal(store.upgradeCatalogPreserveMine(), 0)
  const restored = makeStore().getProductById(legacy.id)
  for (const key of ['title', 'price', 'description', 'image', 'status'])
    assert.equal(restored[key], legacy[key])
  assert.equal(store.products.length, 42)
})

test('拒绝越权修改和无效状态转换', () => {
  const store = makeStore()
  const other = store.getProductById('product_003')
  const original = JSON.stringify(other)
  assert.equal(store.updateProduct(other.id, { price: 1 }), undefined)
  assert.equal(store.markAsSold(other.id), undefined)
  assert.equal(JSON.stringify(other), original)
  const own = store.getProductById('product_001')
  assert.equal(store.reserveProduct(own.id).status, 'reserved')
  assert.equal(store.markAsSold(own.id).status, 'sold')
  assert.equal(store.markAsSold(own.id), undefined)
  assert.equal(store.cancelReserve(own.id), undefined)
  assert.equal(store.relistProduct(own.id).status, 'available')
})

test('版本写入失败回滚商品存储，重试后版本与商品一致', () => {
  const store = makeStore()
  const original = memory.get(STORAGE_KEY)
  const write = localStorage.setItem
  localStorage.setItem = (key, value) => {
    if (key === DATA_VERSION_KEY) throw Error('quota')
    write(key, value)
  }
  const product = store.addProduct(input())
  assert.ok(store.persistenceError)
  assert.equal(memory.get(STORAGE_KEY), original)
  localStorage.setItem = write
  assert.equal(store.saveProducts(), true)
  assert.equal(makeStore().getProductById(product.id).title, input().title)
})

test('损坏记录保留恢复副本，移除的演示附图迁移到有效封面', () => {
  const raw = JSON.stringify([
    {
      ...mockProducts[1],
      image: '/images/products/p02-lamp-2.webp',
      images: ['/images/products/p02-lamp-2.webp', '/images/products/p02-lamp.webp'],
    },
    null,
  ])
  memory.set(STORAGE_KEY, raw)
  const store = makeStore()
  assert.equal(memory.get('campus-market-products-recovery'), raw)
  assert.equal(store.products[0].image, '/images/products/p02-lamp.webp')
  assert.deepEqual(store.products[0].images, ['/images/products/p02-lamp.webp'])
})

test('咨询限制已售和失效商品，验证面交时段并防止重复会话', async () => {
  const { useMessagesStore, MEETUP_TIME_SLOTS } =
    await server.ssrLoadModule('/src/stores/messages.js')
  const pinia = createPinia()
  const products = makeStore(pinia)
  const messages = useMessagesStore(pinia)
  const product = products.getProductById('product_003')
  const thread = messages.openOrCreateThread(product)
  assert.equal(messages.openOrCreateThread(product).id, thread.id)
  assert.equal(messages.openOrCreateThread(products.getProductById('product_001')), null)
  assert.equal(messages.sendMessage(thread.id, '  '), false)
  assert.equal(
    messages.sendMeetupProposal(thread.id, { location: '图书馆', timeSlot: 'invalid' }),
    false,
  )
  assert.equal(
    messages.sendMeetupProposal(thread.id, { location: ' ', timeSlot: MEETUP_TIME_SLOTS[0] }),
    false,
  )
  assert.equal(
    messages.sendMeetupProposal(thread.id, { location: '图书馆', timeSlot: MEETUP_TIME_SLOTS[0] }),
    true,
  )
  product.status = 'sold'
  const count = thread.messages.length
  assert.equal(messages.sendMessage(thread.id, '还在吗'), false)
  assert.equal(
    messages.sendMeetupProposal(thread.id, { location: '图书馆', timeSlot: MEETUP_TIME_SLOTS[0] }),
    false,
  )
  assert.equal(thread.messages.length, count)
  assert.equal(messages.openOrCreateThread(products.getProductById('product_006')), null)
})

test('恢复演示数据同步清理关联记录，写入失败不改变原数据', async () => {
  const { useFavoritesStore } = await server.ssrLoadModule('/src/stores/favorites.js')
  const { useMessagesStore } = await server.ssrLoadModule('/src/stores/messages.js')
  const { useHistoryStore } = await server.ssrLoadModule('/src/stores/history.js')
  const { resetAllDemoData } = await server.ssrLoadModule('/src/utils/resetDemo.js')
  const pinia = createPinia()
  const products = makeStore(pinia)
  const favorites = useFavoritesStore(pinia)
  const messages = useMessagesStore(pinia)
  const history = useHistoryStore(pinia)
  const created = products.addProduct(input())
  favorites.toggle(created.id)
  history.recordView(created.id)
  messages.openOrCreateThread(products.getProductById('product_003'))
  const saved = new Map(memory)
  const write = localStorage.setItem
  localStorage.setItem = (key, value) => {
    if (key === 'campus-market-favorites' && value === '[]') throw Error('quota')
    write(key, value)
  }
  assert.equal(resetAllDemoData(), false)
  assert.deepEqual(memory, saved)
  assert.ok(products.getProductById(created.id))
  assert.ok(favorites.has(created.id))
  localStorage.setItem = write
  assert.equal(resetAllDemoData(), true)
  assert.equal(products.products.length, 30)
  assert.equal(products.getProductById(created.id), undefined)
  assert.deepEqual(favorites.ids, [])
  assert.deepEqual(history.viewedIds, [])
  assert.ok(messages.threads.every((thread) => products.getProductById(thread.productId)))
})

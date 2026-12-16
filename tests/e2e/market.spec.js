import { test, expect, fill, data, photo, block } from './fixture.js'
import { networkInterfaces } from 'node:os'

test('组合筛选、校园专题、前进后退、刷新与重置', async ({ page: p }) => {
  await p.goto('/?status=x&category=no&sort=no&keyword=a&keyword=b')
  const cards = p.locator('.square-card')
  await expect(cards).toHaveCount(30)
  const before = await data(p)

  await p.getByLabel('状态', { exact: true }).selectOption('available')
  await p.getByRole('group', { name: '商品分类' }).getByRole('button', { name: '数码配件' }).click()
  await p.getByLabel('排序', { exact: true }).selectOption('price-desc')
  const descPrices = await p.locator('.square-price').allTextContents()
  expect(descPrices.length).toBeGreaterThanOrEqual(4)
  const numericDesc = descPrices.map((text) => Number(text.replace(/[^\d.]/g, '')))
  expect(numericDesc).toEqual([...numericDesc].sort((a, b) => b - a))

  await p.getByLabel('排序', { exact: true }).selectOption('price-asc')
  const ascPrices = await p.locator('.square-price').allTextContents()
  const numericAsc = ascPrices.map((text) => Number(text.replace(/[^\d.]/g, '')))
  expect(numericAsc).toEqual([...numericAsc].sort((a, b) => a - b))

  await p.getByRole('searchbox').fill(' 机械键盘 ')
  await expect(cards).toHaveCount(1)
  await cards.click()
  await p.goBack()
  await expect(p.getByRole('searchbox')).toHaveValue(' 机械键盘 ')
  await p.goForward()
  await p.locator('.back-link').click()
  await p.reload()
  await expect(cards).toHaveCount(1)
  await expect(p.getByLabel('状态', { exact: true })).toHaveValue('available')

  await p.getByLabel('状态', { exact: true }).selectOption('sold')
  await expect(cards).toHaveCount(0)
  await p.getByRole('button', { name: '重置筛选' }).first().click()
  await expect(p).toHaveURL(/\/$/)
  await expect(cards).toHaveCount(30)

  // 验证校园专题真实筛选与再次点击取消
  const topicBtn = p.getByRole('button', { name: /毕业季清仓/ })
  await topicBtn.click()
  await expect(topicBtn).toHaveAttribute('aria-pressed', 'true')
  const topicCount = await cards.count()
  expect(topicCount).toBeGreaterThan(0)
  expect(topicCount).toBeLessThan(30)
  await topicBtn.click()
  await expect(cards).toHaveCount(30)

  expect(await data(p)).toEqual(before)
})

const lan = Object.values(networkInterfaces())
  .flat()
  .find((net) => net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.'))

for (const origin of ['http://localhost:4319', 'http://' + lan?.address + ':4319']) {
  test(
    '带图发布与编辑 ' + (origin.includes('localhost') ? 'localhost' : 'LAN HTTP'),
    async ({ page: p }) => {
      if (!origin.includes('localhost')) expect(lan, '需要非回环 IPv4 网卡').toBeDefined()
      await p.goto(origin + '/publish')
      expect(await p.evaluate(() => isSecureContext)).toBe(origin.includes('localhost'))
      await fill(p)
      const src = await photo(p)
      await expect(p.locator('.image-preview img')).toHaveAttribute('src', src)
      await p.locator('button[type=submit]').click()
      await expect(p.locator('h1')).toHaveText('校园台灯')
      if (!origin.includes('localhost')) {
        expect(await p.evaluate(() => typeof navigator.clipboard)).toBe('undefined')
        await p.getByRole('button', { name: '复制联系方式' }).click()
        await expect(p.getByText('请长按或选中文本手动复制')).toBeVisible()
        expect(await p.evaluate(() => getSelection().toString())).toBe('demo_test')
        await expect(p.getByText('联系方式已复制', { exact: true })).toHaveCount(0)
      }
      const original = (await data(p))[0]
      expect(original.id).toMatch(/^product_[0-9a-f-]{36}$/)
      await p.locator('.detail-hero .favorite').click()
      await p.locator('.main-nav a[href="/mine"]').click()
      const edit = p.getByLabel('编辑校园台灯')
      await edit.click()
      await p.locator('#product-title').fill('取消')
      await p.getByRole('button', { name: '取消', exact: true }).click()
      await expect(edit).toBeVisible()
      expect((await data(p))[0]).toEqual(original)
      await edit.click()
      await p.locator('#product-title').fill('改名台灯')
      await p.locator('#product-price').fill('17')
      const changed = await photo(p, 'jpeg')
      await expect(p.locator('.image-preview img')).toHaveAttribute('src', changed)
      await p.locator('button[type=submit]').click()
      await expect(p.locator('h1')).toHaveText('改名台灯')
      await p.reload()
      await expect(p.locator('.product-price')).toHaveText('¥17.00')
      expect((await data(p))[0]).toEqual({
        ...original,
        title: '改名台灯',
        price: 17,
        image: changed,
        images: [changed],
      })
      await p.locator('.main-nav a[href="/favorites"]').click()
      await expect(p.locator('.square-card').first()).toContainText('改名台灯')
      await expect(p.locator('.square-price').first()).toHaveText('¥17.00')
      await expect(p.locator('.square-image').first()).toHaveAttribute('src', changed)
    },
  )
}

test('收藏、确认焦点、预留、已售和重新上架跨页同步', async ({ page: p }) => {
  await p.goto('/')
  await p.getByLabel('收藏二手数据结构教材').click()
  await p.locator('.square-card').filter({ hasText: '二手数据结构教材' }).click()
  await expect(p.locator('.detail-hero .favorite')).toHaveAttribute('aria-pressed', 'true')
  await p.locator('.detail-hero .favorite').click()
  await p.goto('/favorites')
  await expect(p.getByText('去商品广场')).toBeVisible()
  await p.goto('/items/product_001')
  await p.locator('.detail-hero .favorite').click()

  for (const [action, confirm, status] of [
    ['标记预留', '确认预留', '已预留'],
    ['取消预留', '恢复在售', '在售'],
    ['标记已售', '确认已售', '已售'],
    ['重新上架', '确认上架', '在售'],
  ]) {
    await p.goto('/mine')
    const row = p.locator('.mine-item').filter({ hasText: '二手数据结构教材' })
    const trigger = row.getByText(action, { exact: true })
    await trigger.press('Enter')
    const cancel = row.getByText('取消', { exact: true })
    await expect(cancel).toBeFocused()
    await cancel.press('Enter')
    await expect(row.locator('.mine-actions button.button-primary')).toBeFocused()
    await row.getByText(action, { exact: true }).click()
    await row.getByText(confirm, { exact: true }).click()
    await expect(row.locator('.badge')).toHaveText(status)
    for (const url of ['/favorites', '/', '/items/product_001']) {
      await p.goto(url)
      const badge = url.startsWith('/items')
        ? p.locator('.product-tags .badge').first()
        : p
            .locator('.square-card')
            .filter({ hasText: '二手数据结构教材' })
            .first()
            .locator('.badge')
      await expect(badge).toHaveText(status)
    }
  }
})

test('收藏存储失败可恢复', async ({ page: p }) => {
  await block(p, 'campus-market-favorites')
  await p.goto('/items/product_001')
  await p.evaluate(() => (window.blocked = true))
  await p.locator('.detail-hero .favorite').click()
  await expect(p.getByRole('alert')).toContainText('仅在本次访问')
  await p.evaluate(() => (window.blocked = false))
  await p.getByText('重试收藏').click()
  await p.reload()
  await expect(p.locator('.detail-hero .favorite')).toHaveAttribute('aria-pressed', 'true')
})

test('复制成功与拒绝回退', async ({ page: p }) => {
  await p.goto('/items/product_001')
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copied = text
        },
      },
    }),
  )
  await p.getByText('复制联系方式').click()
  await expect(p.getByText('联系方式已复制')).toBeVisible()
  expect(await p.evaluate(() => window.copied)).toBe('demo_seller_001')
  await p.evaluate(
    () =>
      (navigator.clipboard.writeText = async () => {
        throw Error()
      }),
  )
  await p.getByText('复制联系方式').click()
  await expect(p.getByText(/手动复制/)).toBeVisible()
  expect(await p.evaluate(() => getSelection().toString())).toBe('demo_seller_001')
})

test('路由、图片回退和历史字段', async ({ page: p }) => {
  await p.goto('/')
  const products = await data(p)
  Object.assign(products[0], {
    category: '旧分类',
    condition: '旧成色',
    image: 'data:image/png;base64,AAAA',
    images: ['data:image/png;base64,AAAA'],
  })
  await p.evaluate(
    (items) => localStorage.setItem('campus-market-products', JSON.stringify(items)),
    products,
  )
  for (const url of ['/', '/mine', '/items/product_001', '/publish?edit=product_001']) {
    await p.goto(url)
    await expect(p.locator('img[src$="placeholder.svg"]').first()).toBeVisible()
  }
  await p.locator('button[type=submit]').click()
  await expect(p.locator('.product-tags')).toContainText('旧成色')
  await expect(p.locator('.product-tags')).toContainText('旧分类')
  for (const id of ['product_003', 'missing']) {
    await p.goto('/publish?edit=' + id)
    await expect(p.locator('.empty-title')).toBeVisible()
    await expect(p.locator('form')).toHaveCount(0)
  }
  await p.goto('/items/missing')
  await expect(p.locator('h1')).toContainText('不存在')
  await p.goto('/bad-route')
  await expect(p.locator('h1')).toContainText('页面')
})

test('同组件详情切换、多图画廊切换与同价排序', async ({ page: p }) => {
  await p.goto('/items/product_004')
  await expect(p.locator('.gallery-counter')).toHaveText('1 / 2')
  await p.getByRole('button', { name: '查看下一张商品图' }).click()
  await expect(p.locator('.gallery-counter')).toHaveText('2 / 2')
  await expect(p.locator('.gallery-stage img')).toHaveAttribute('src', /p04-keyboard-2[.]webp/)

  await p.evaluate(() =>
    document
      .querySelector('#app')
      .__vue_app__.config.globalProperties.$router.push('/items/product_005'),
  )
  await expect(p.locator('h1')).toHaveText('入门羽毛球拍')
  await expect(p.getByText(/该商品已售出/)).toBeVisible()

  const products = await data(p)
  products[0].price = 1
  products[1].price = 1
  await p.evaluate(
    (items) => localStorage.setItem('campus-market-products', JSON.stringify(items)),
    products,
  )
  await p.goto('/?sort=price-asc&status=available')
  await expect(p.locator('.square-card h2').nth(1)).toHaveText(products[0].title)
  await expect(p.locator('.square-card h2').nth(2)).toHaveText(products[1].title)
})

test('按状态管理与重新上架存储恢复', async ({ page: p }) => {
  await block(p, 'campus-market-products')
  await p.goto('/mine')
  await p.locator('.filter-button').last().click()
  await expect(p.locator('.mine-item')).toHaveCount(1)
  await p.evaluate(() => (window.blocked = true))
  await p.getByText('重新上架', { exact: true }).click()
  await p.getByText('确认上架', { exact: true }).click()
  await expect(p.locator('.notice')).toContainText('未能保存')
  await expect(p.locator('.filter-button').last()).toBeFocused()
  await p.evaluate(() => (window.blocked = false))
  await p.getByText('重试保存').click()
  await p.reload()
  await expect(
    p.locator('.mine-item').filter({ hasText: '羽毛球拍' }).locator('.badge'),
  ).toHaveText('在售')
})

test('我的发布反复更换图片时重新应用占位图', async ({ page: p }) => {
  const id = 'product_001'
  const broken = 'data:image/png;base64,AAAA'
  await p.addInitScript(
    ([id, broken]) => {
      const key = 'campus-market-products'
      const stored = JSON.parse(localStorage.getItem(key) || 'null')
      if (!stored || sessionStorage.getItem('image-history-fixture')) return
      const item = stored.find((entry) => entry.id === id)
      item.image = broken
      item.images = [broken]
      localStorage.setItem(key, JSON.stringify(stored))
      sessionStorage.setItem('image-history-fixture', '1')
    },
    [id, broken],
  )
  await p.goto('/mine')
  await p.reload()
  const row = p.locator('.mine-item').filter({ hasText: '二手数据结构教材' })
  const image = row.locator('img')
  const expectFallback = async () => {
    await expect(image).toHaveAttribute('src', /placeholder[.]svg$/)
    await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
  }
  await expectFallback()
  await row.getByRole('link', { name: '编辑二手数据结构教材' }).click()
  const replacement = await photo(p, 'png', 'blue')
  await expect(p.locator('.image-preview img')).toHaveAttribute('src', replacement)
  await p.locator('button[type=submit]').click()
  await expect(p).toHaveURL(/items\/product_001$/)
  await p.locator('.main-nav a[href="/mine"]').click()
  await expect(image).toHaveAttribute('src', replacement)
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(20)

  const update = (source) =>
    p.evaluate(
      ([id, source]) => {
        const pinia = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
        const target = pinia.state.value.product.products.find((item) => item.id === id)
        target.image = source
        target.images = [source]
      },
      [id, source],
    )
  await update(broken)
  await expectFallback()
  await update(replacement)
  await expect(image).toHaveAttribute('src', replacement)
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(20)
  await update(broken)
  await expectFallback()
})

test('站内咨询、约面交与刷新持久化', async ({ page: p }) => {
  await p.goto('/items/product_003')
  await p.getByRole('button', { name: /站内咨询/ }).click()
  await expect(p).toHaveURL(/\/messages\?thread=thread_product_003/)
  await p.getByRole('button', { name: '能小刀一点吗？' }).click()
  await expect(p.locator('.message-stream')).toContainText('演示模拟回复')

  await p.getByRole('button', { name: '约定校内面交' }).click()
  await p.locator('.meetup-form input').first().fill('西区教学楼一楼大厅')
  await p.getByRole('button', { name: '发送面交约定' }).click()
  await expect(p.locator('.meetup-bubble')).toContainText('西区教学楼一楼大厅')

  await p.reload()
  await expect(p.locator('.meetup-bubble')).toContainText('西区教学楼一楼大厅')
})

test('切换咨询会话时草稿按商品隔离', async ({ page: p }) => {
  await p.goto('/messages?thread=thread_product_004')
  const input = p.getByLabel('咨询消息输入框')
  await input.fill('想看看键盘')
  await p.locator('.thread-item').nth(1).click()
  await expect(input).toHaveValue('')
  await p.locator('.thread-item').filter({ hasText: '机械键盘' }).click()
  await expect(input).toHaveValue('想看看键盘')
})

test('旧版 localStorage 六件数据无损迁移与一键补充 V3 集市', async ({ page: p }) => {
  await p.addInitScript(() => {
    if (sessionStorage.getItem('legacy-v2-seeded')) return
    localStorage.setItem(
      'campus-market-products',
      JSON.stringify([
        {
          id: 'product_001',
          title: '老用户改过的教材',
          price: 20,
          category: '教材书籍',
          condition: '九成新',
          description: '保留老用户编辑内容',
          image: '/images/book.svg',
          contact: 'demo_seller_001',
          pickupLocation: '学校图书馆门口',
          ownerId: 'user_001',
          status: 'available',
          createdAt: '2026-11-14T10:00:00+08:00',
        },
      ]),
    )
    localStorage.removeItem('campus-market-data-version')
    sessionStorage.setItem('legacy-v2-seeded', '1')
  })
  await p.goto('/')
  await expect(p.locator('.square-card')).toHaveCount(1)
  await expect(p.locator('.square-card img')).toHaveAttribute('src', /p01-book[.]webp/)
  await expect(p.getByText('补充新版演示商品')).toBeVisible()
  await p.getByRole('button', { name: '补充新版演示商品' }).click()
  await expect(p.locator('.square-card')).toHaveCount(30)
  await expect(p.locator('.square-card').filter({ hasText: '老用户改过的教材' })).toHaveCount(1)
})

test('恢复演示数据需要确认并同步清理关联记录', async ({ page: p }) => {
  await p.goto('/publish')
  await fill(p)
  await p.locator('button[type=submit]').click()
  await expect(p.locator('h1')).toHaveText('校园台灯')
  await p.locator('.detail-hero .favorite').click()
  await p.locator('.main-nav a[href="/mine"]').click()
  await p.getByRole('button', { name: '恢复默认演示数据' }).click()
  await p.getByRole('button', { name: '取消', exact: true }).click()
  expect(await data(p)).toHaveLength(31)
  await p.getByRole('button', { name: '恢复默认演示数据' }).click()
  await p.getByRole('button', { name: '确认恢复 30 件默认数据' }).click()
  await expect(p.getByRole('status').filter({ hasText: '已恢复 30 件' })).toBeVisible()
  await p.reload()
  expect(await data(p)).toHaveLength(30)
  expect(
    await p.evaluate(() => JSON.parse(localStorage.getItem('campus-market-favorites'))),
  ).toEqual([])
  expect(await p.evaluate(() => JSON.parse(localStorage.getItem('campus-market-history')))).toEqual(
    {
      viewedIds: [],
      searches: [],
    },
  )
})

import { test, expect, fill, data, photo, block } from './fixture.js'
import { networkInterfaces } from 'node:os'
test('组合筛选、前进后退、刷新与重置', async ({ page: p }) => {
  await p.goto('/?status=x&category=no&sort=no&keyword=a&keyword=b')
  const cards = p.locator('.square-card')
  await expect(cards).toHaveCount(6)
  const before = await data(p)
  await p.getByLabel('状态', { exact: true }).selectOption('available')
  await p.getByLabel('分类', { exact: true }).selectOption('数码配件')
  await p.getByLabel('排序', { exact: true }).selectOption('price-desc')
  await expect(p.locator('.square-price')).toHaveText(['¥89.00', '¥60.00'])
  await p.getByLabel('排序', { exact: true }).selectOption('price-asc')
  await expect(p.locator('.square-price')).toHaveText(['¥60.00', '¥89.00'])
  await p.getByRole('searchbox').fill(' 耳机 ')
  await expect(cards).toHaveCount(1)
  await cards.click()
  await p.goBack()
  await expect(p.getByRole('searchbox')).toHaveValue(' 耳机 ')
  await p.goForward()
  await p.locator('.back-link').click()
  await p.reload()
  await expect(cards).toHaveCount(1)
  await expect(p.getByLabel('状态', { exact: true })).toHaveValue('available')
  await p.getByLabel('状态', { exact: true }).selectOption('sold')
  await expect(cards).toHaveCount(0)
  await p.getByText('重置筛选').click()
  await expect(p).toHaveURL(/\/$/)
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
      await p.locator('.favorite').click()
      await p.locator('nav a[href="/mine"]').click()
      const edit = p.getByLabel('编辑校园台灯')
      await edit.click()
      await p.locator('#product-title').fill('取消')
      await p.getByText('取消', { exact: true }).click()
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
      })
      await p.locator('nav a[href="/favorites"]').click()
      await expect(p.locator('.square-card')).toContainText('改名台灯')
      await expect(p.locator('.square-price')).toHaveText('¥17.00')
      await expect(p.locator('.square-image')).toHaveAttribute('src', changed)
    },
  )
}
test('收藏、确认焦点、已售和重新上架跨页同步', async ({ page: p }) => {
  await p.goto('/')
  await p.getByLabel('收藏二手数据结构教材').click()
  await p.locator('.square-card').filter({ hasText: '二手数据结构教材' }).click()
  await expect(p.locator('.favorite')).toHaveAttribute('aria-pressed', 'true')
  await p.locator('.favorite').click()
  await p.goto('/favorites')
  await expect(p.getByText('去商品广场')).toBeVisible()
  await p.goto('/items/product_001')
  await p.locator('.favorite').click()
  for (const [action, confirm, status] of [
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
    await expect(trigger).toBeFocused()
    await trigger.click()
    await row.getByText(confirm, { exact: true }).click()
    await expect(row.locator('.badge')).toHaveText(status)
    await expect(row.locator('.mine-actions button')).toBeFocused()
    for (const url of ['/favorites', '/', '/items/product_001']) {
      await p.goto(url)
      const badge = url.startsWith('/items')
        ? p.locator('.product-tags .badge').first()
        : p.locator('.square-card').filter({ hasText: '二手数据结构教材' }).locator('.badge')
      await expect(badge).toHaveText(status)
    }
  }
})
test('收藏存储失败可恢复', async ({ page: p }) => {
  await block(p, 'campus-market-favorites')
  await p.goto('/items/product_001')
  await p.evaluate(() => (window.blocked = true))
  await p.locator('.favorite').click()
  await expect(p.getByRole('alert')).toContainText('仅在本次访问')
  await p.evaluate(() => (window.blocked = false))
  await p.getByText('重试收藏').click()
  await p.reload()
  await expect(p.locator('.favorite')).toHaveAttribute('aria-pressed', 'true')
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

test('同组件详情切换与同价排序', async ({ page: p }) => {
  await p.goto('/items/product_001')
  await p.evaluate(() =>
    document
      .querySelector('#app')
      .__vue_app__.config.globalProperties.$router.push('/items/product_005'),
  )
  await expect(p.locator('h1')).toHaveText('入门羽毛球拍')
  await expect(p.getByText('该商品已售出。')).toBeVisible()
  const products = await data(p)
  products[1].price = products[0].price
  await p.evaluate(
    (items) => localStorage.setItem('campus-market-products', JSON.stringify(items)),
    products,
  )
  await p.goto('/?sort=price-asc')
  await expect(p.locator('.square-card h2').first()).toHaveText(products[0].title)
  await expect(p.locator('.square-card h2').nth(1)).toHaveText(products[1].title)
})
test('按状态管理与重新上架存储恢复', async ({ page: p }) => {
  await block(p, 'campus-market-products')
  await p.goto('/mine')
  await p.locator('.filter-button').last().click()
  await expect(p.locator('.mine-item')).toHaveCount(1)
  await p.evaluate(() => (window.blocked = true))
  await p.getByText('重新上架', { exact: true }).click()
  await p.getByText('确认上架').click()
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
      stored.find((item) => item.id === id).image = broken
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
  await p.locator('nav a[href="/mine"]').click()
  await expect(image).toHaveAttribute('src', replacement)
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(20)
  // Keep the same listing mounted so a stale fallback flag would block the next fallback.
  const update = (source) =>
    p.evaluate(
      ([id, source]) => {
        const pinia = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
        pinia.state.value.product.products.find((item) => item.id === id).image = source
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

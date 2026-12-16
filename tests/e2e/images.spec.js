import { test, expect, fill, photo, data, block } from './fixture.js'

test('错误定位、格式、大小、解码、多图与零元无图', async ({ page: p }) => {
  await p.goto('/publish')
  const submit = p.locator('button[type=submit]')
  await submit.click()
  await expect(p.locator('#product-title')).toBeFocused()
  await expect(p.locator('#product-title')).toHaveAccessibleDescription('请填写商品标题')
  await fill(p)
  for (const price of ['-1', '1.234']) {
    await p.locator('#product-price').fill(price)
    await submit.click()
    await expect(p.locator('#product-price')).toBeFocused()
  }
  await p.locator('#product-price').fill('0')
  for (const type of ['jpeg', 'png', 'webp']) {
    const src = await photo(p, type)
    await expect(p.locator('.image-preview img')).toHaveAttribute('src', src)
  }

  // 测试多图追加与缩略图列表
  const extraSrc = await p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 24
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'orange'
    ctx.fillRect(0, 0, 24, 24)
    return c.toDataURL('image/png')
  })
  await p.locator('#product-image-extra').setInputFiles({
    name: 'extra.png',
    mimeType: 'image/png',
    buffer: Buffer.from(extraSrc.split(',')[1], 'base64'),
  })
  await expect(p.locator('.thumb-card')).toHaveCount(2)

  await p.getByText('清除图片').click()
  const file = p.locator('#product-image')
  for (const [size, error] of [
    [512001, '超过'],
    [20, '无法解码'],
  ]) {
    await file.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(size) })
    await expect(p.locator('.image-row [role=alert]')).toContainText(error)
  }
  await submit.click()
  await expect(p.locator('.product-price')).toHaveText('¥0.00')
  await expect(p.locator('.product-image')).toHaveAttribute('src', /placeholder\.svg/)
})

async function holdImages(p) {
  await p.evaluate(() => {
    window.probes = []
    window.Image = class {
      constructor() {
        window.probes.push(this)
      }
    }
  })
}

async function late(p, index, event = 'onload') {
  await p.evaluate(([i, event]) => window.probes[i][event](), [index, event])
}

async function queue(p, index, color = 'red') {
  const result = await photo(p, 'png', color)
  await expect.poll(() => p.evaluate(() => window.probes.length)).toBe(index + 1)
  return result
}

test('连续换图、非法文件、清除、超时、卸载和切换商品', async ({ page: p }) => {
  await p.goto('/publish')
  await fill(p)
  await holdImages(p)
  const preview = p.locator('.image-preview img')
  const submit = p.locator('button[type=submit]')
  await queue(p, 0)
  await expect(submit).toBeDisabled()
  await p.locator('form').evaluate((f) => f.requestSubmit())
  expect((await data(p)).length).toBe(30)
  const last = await queue(p, 1, 'blue')
  await late(p, 1)
  await late(p, 0)
  await expect(preview).toHaveAttribute('src', last)
  await queue(p, 2)
  await p
    .locator('#product-image')
    .setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') })
  await late(p, 2)
  await expect(preview).toHaveAttribute('src', last)
  await expect(p.locator('.image-row [role=alert]')).toContainText('仅支持')
  await queue(p, 3)
  await p.getByText('清除图片').click()
  await late(p, 3)
  await expect(preview).toHaveCount(0)
  await p.clock.install()
  await queue(p, 4)
  await p.clock.fastForward(11000)
  await late(p, 4)
  await late(p, 4, 'onerror')
  await expect(p.locator('.image-row [role=alert]')).toContainText('超时')
  await expect(submit).toBeEnabled()
  await expect(preview).toHaveCount(0)
  await queue(p, 5)
  await p.evaluate(() =>
    document
      .querySelector('#app')
      .__vue_app__.config.globalProperties.$router.push('/publish?edit=product_001'),
  )
  await late(p, 5)
  await expect(preview).toHaveAttribute('src', /p01-book[.]webp/)
  await queue(p, 6)
  await p.locator('.main-nav a[href="/mine"]').click()
  await late(p, 6)
  await p.locator('.header-publish').click()
  await expect(preview).toHaveCount(0)
})

test('处理中重试被拦截，恢复后只保存一件最新商品', async ({ page: p }) => {
  await block(p, 'campus-market-products')
  await p.goto('/publish')
  await fill(p)
  await p.evaluate(() => (window.blocked = true))
  await p.locator('button[type=submit]').click()
  const retry = p.locator('.pending button').first()
  await expect(retry).toBeVisible()
  await holdImages(p)
  await queue(p, 0)
  await expect(retry).toBeDisabled()
  await p.getByText('清除图片').click()
  await p.locator('#product-title').fill('重试成功')
  await p.evaluate(() => (window.blocked = false))
  await retry.click()
  await expect(p.locator('h1')).toHaveText('重试成功')
  const products = await data(p)
  expect(products.length).toBe(31)
  expect(products[0].title).toBe('重试成功')
})

test('批量选图校验后保留顺序，失败时不覆盖已选图片', async ({ page: p }) => {
  await p.goto('/publish')
  await fill(p)
  const sources = await p.evaluate(() =>
    ['red', 'blue', 'green'].map((color) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 20
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 20, 20)
      return canvas.toDataURL('image/png')
    }),
  )
  const files = sources.map((src, i) => ({
    name: `${i}.png`,
    mimeType: 'image/png',
    buffer: Buffer.from(src.split(',')[1], 'base64'),
  }))
  await p.locator('#product-image').setInputFiles(files)
  await expect(p.locator('.thumb-card')).toHaveCount(3)
  await expect(p.locator('.image-preview img')).toHaveAttribute('src', sources[0])
  await p
    .locator('#product-image-extra')
    .setInputFiles([
      files[0],
      { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.alloc(20) },
    ])
  await expect(p.locator('.image-row [role=alert]')).toContainText('最多')
  await p
    .locator('#product-image')
    .setInputFiles([
      files[0],
      { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.alloc(20) },
    ])
  await expect(p.locator('.image-row [role=alert]')).toContainText('解码')
  await expect(p.locator('.thumb-card')).toHaveCount(3)
  await p.getByRole('button', { name: '设封面' }).first().click()
  await expect(p.locator('.image-preview img')).toHaveAttribute('src', sources[1])
  await p.getByRole('button', { name: '移除第 3 张图片' }).click()
  await expect(p.locator('.thumb-card')).toHaveCount(2)
  await p.locator('button[type=submit]').click()
  await expect(p.locator('h1')).toHaveText('校园台灯')
  expect((await data(p))[0].images).toEqual([sources[1], sources[0]])
})

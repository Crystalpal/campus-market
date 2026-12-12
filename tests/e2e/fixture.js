import { test as base, expect } from '@playwright/test'
export { expect }
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    page.on('requestfailed', (request) => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url())
    })
    await use(page)
    expect(errors).toEqual([])
  },
})
export const data = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('campus-market-products')))
export async function fill(page) {
  for (const [field, value] of Object.entries({
    title: '校园台灯',
    price: '18.50',
    description: '自习用灯',
    contact: 'demo_test',
    location: '图书馆',
  }))
    await page.locator('#product-' + field).fill(value)
}
export async function photo(page, type = 'png', color = 'green') {
  const src = await page.evaluate(
    ([type, color]) => {
      const c = document.createElement('canvas')
      c.width = c.height = 20
      const ctx = c.getContext('2d')
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 20, 20)
      return c.toDataURL('image/' + type)
    },
    [type, color],
  )
  await page.locator('#product-image').setInputFiles({
    name: 'demo.' + type,
    mimeType: 'image/' + type,
    buffer: Buffer.from(src.split(',')[1], 'base64'),
  })
  return src
}
export async function block(page, key) {
  await page.addInitScript((key) => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === key && window.blocked) throw new DOMException('quota', 'QuotaExceededError')
      return write.call(this, k, v)
    }
  }, key)
}

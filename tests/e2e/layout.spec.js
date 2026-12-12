import { test, expect } from './fixture.js'
const routes = {
  square: '/',
  detail: '/items/product_001',
  publish: '/publish',
  edit: '/publish?edit=product_001',
  mine: '/mine',
  favorites: '/favorites',
}
for (const width of [320, 375, 768, 1280]) {
  test('布局与图片 ' + width, async ({ page: p }, info) => {
    await p.setViewportSize({ width, height: width < 500 ? 812 : 900 })
    await p.goto('/')
    await p.getByLabel('收藏二手数据结构教材').click()
    await p.getByLabel('收藏机械键盘').click()
    for (const [name, url] of Object.entries(routes)) {
      await p.goto(url)
      await expect(p.locator('h1')).toBeVisible()
      await p.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].map((i) => {
            i.loading = 'eager'
            return i.decode()
          }),
        )
      })
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const clipped = await p.evaluate(() =>
        [...document.querySelectorAll('button,.nav-link,.button,h1,h2')]
          .filter(
            (e) =>
              e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1,
          )
          .map((e) => e.textContent),
      )
      expect(clipped).toEqual([])
      if (width === 375 || width === 1280)
        await p.screenshot({ path: info.outputPath(name + '-' + width + '.png'), fullPage: true })
    }
  })
}

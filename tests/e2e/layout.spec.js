import { test, expect } from './fixture.js'

const routes = {
  square: '/',
  detail: '/items/product_004',
  messages: '/messages',
  publish: '/publish',
  edit: '/publish?edit=product_001',
  mine: '/mine',
  favorites: '/favorites',
}

for (const width of [320, 375, 768, 1280, 1440]) {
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
          [...document.images].map((img) => {
            img.loading = 'eager'
            if (img.complete && img.naturalWidth > 0) return Promise.resolve()
            return img.decode()
          }),
        )
      })
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth)
      expect(overflow, `${name} @ ${width}px overflow`).toBeLessThanOrEqual(width)

      const clipped = await p.evaluate(() =>
        [...document.querySelectorAll('button,.nav-link,.button,h1,h2')]
          .filter((e) => {
            const style = getComputedStyle(e)
            if (style.display === 'none' || style.visibility === 'hidden') return false
            const rect = e.getBoundingClientRect()
            if (rect.width === 0 || rect.height === 0) return false
            // 允许横向滚动容器（分类胶囊条、热搜、专题条）内部元素在滚动视口之外
            if (e.closest('.category-bar,.quick-terms,.topic-strip,.quick-bar')) return false
            // 允许带 -webkit-line-clamp 或 ellipsis 的卡片标题正常截断
            if (e.classList.contains('card-title')) return false
            return e.scrollWidth > e.clientWidth + 2 || rect.right > innerWidth + 2
          })
          .map((e) => e.textContent?.trim()),
      )
      expect(clipped, `${name} @ ${width}px clipped elements`).toEqual([])

      if (width === 375 || width === 1280) {
        await p.evaluate(() => window.scrollTo(0, 0))
        await p.screenshot({
          path: info.outputPath(`${name}-${width}.png`),
          fullPage: name !== 'square',
        })
      }
    }
  })
}

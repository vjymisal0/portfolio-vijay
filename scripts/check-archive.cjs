const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:3000'
const sections = [
  ['/old', 'Software engineer,'],
  ['/old/experience', 'Experience'],
  ['/old/builds', "Things I've built"],
  ['/old/oss', 'Open Source'],
]

;(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const sitemap = await page.request.get(base + '/sitemap.xml')
    assert.ok(sitemap.ok())
    assert.doesNotMatch(await sitemap.text(), /\/old/)
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      await page.goto(base)
      assert.equal(await page.locator('h1').innerText(), 'Vijay Misal')
      assert.equal(await page.locator('a[href*="/old"], meta[name=robots][content*="noindex"]').count(), 0)
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(10, 10, 10)')
      const nav = page.getByRole('navigation', { name: 'Main navigation' })
      for (const [path, title] of sections) {
        if (path === '/old') assert.equal((await page.goto(base + path)).status(), 200)
        else await nav.locator(`a[href="${path}"]`).click()
        await page.waitForURL(base + path)
        await page.locator('h1').filter({ hasText: title }).waitFor()
        assert.equal(await nav.locator('[aria-current=page]').getAttribute('href'), path)
        assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/)
        assert.equal(await page.locator('a[href^="/"]:not([href^="/old"])').count(), 0)
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('header')).position), 'fixed')
        assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(250, 248, 245)')
        const res = await page.request.get(base + path)
        assert.equal(res.status(), 200)
        assert.match(await res.text(), /name="robots" content="noindex/)
      }
      await page.keyboard.press('Control+k')
      const input = page.getByPlaceholder('Type a command or search...')
      await input.fill('Home')
      await input.press('Enter')
      await page.waitForURL(base + '/old')
      await page.locator('#intro-title').waitFor()
      console.log(`PASS ${width}px archive navigation, direct URLs, search, isolated layout and indexing`)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })

const assert = require('node:assert/strict')
const { chromium } = require('playwright')

;(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const base = process.env.PORTFOLIO_URL || 'http://localhost:3000'
    async function checkGrid() {
      const grid = await page.locator('main').evaluate(el => {
        const css = getComputedStyle(el.parentElement)
        return [css.backgroundImage, css.backgroundSize]
      })
      assert.match(grid[0], /radial-gradient/)
      assert.equal(grid[1], '18px 18px')
    }
    async function checkSculpture() {
      const canvas = page.locator('canvas')
      await page.waitForFunction(() => {
        const el = document.querySelector('canvas')
        if (!el || el.width <= 300) return false
        const { data } = el.getContext('2d').getImageData(0, 0, el.width, el.height)
        return data.some((value, i) => i % 4 === 3 && value > 0)
      })
      const initial = await canvas.evaluate(el => el.toDataURL())
      await canvas.press('ArrowRight')
      await page.waitForFunction(before => document.querySelector('canvas').toDataURL() !== before, initial)
      for (const shape of ['Helix', 'Lattice', 'Processor']) {
        await page.getByRole('button', { name: 'Next shape' }).click()
        await page.getByText(shape, { exact: false }).waitFor()
      }
      await page.getByRole('button', { name: 'Previous shape' }).click()
      await page.getByText('Lattice', { exact: false }).waitFor()
    }

    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(base)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await checkGrid()
      await checkSculpture()
      assert.match(await page.locator('h1').innerText(), /^Vijay Misal\.$/)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      assert.equal(await page.getByRole('region', { name: 'home content' }).evaluate(el => el.scrollWidth > el.clientWidth), false)
      await page.getByText(/\d+:\d{2} [AP]M IST/i).waitFor()
      // Keep the test from overwriting the user's clipboard.
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async text => { window.copiedText = text } }
        })
      })
      await page.getByRole('button', { name: 'Copy email address' }).click()
      await page.getByText('Email copied', { exact: true }).waitFor()
      assert.equal(await page.evaluate(() => window.copiedText), 'misalvijay153@gmail.com')
      await page.getByRole('button', { name: 'Open command bar' }).click()
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await page.getByRole('link', { name: 'Explore my work', exact: true }).click()
      await page.getByRole('heading', { name: "Things I've built" }).waitFor()
      assert.equal(await page.locator('nav[aria-label="Main navigation"] [aria-current="page"]').getAttribute('href'), '/builds')
      await page.goBack()
      await page.getByRole('heading', { level: 1 }).waitFor()
      console.log(`PASS ${width}px: homepage, grid, sculpture, email, command bar, overflow, work CTA, active navigation, browser back`)
    }
    for (const [section, title] of [['experience', 'Experience'], ['builds', "Things I've built"], ['oss', 'Open Source']]) {
      await page.goto(`${base}/${section}`)
      const heading = page.getByRole('heading', { name: title, exact: true })
      await heading.waitFor()
      await checkGrid()
      const style = await heading.evaluate(el => {
        const css = getComputedStyle(el)
        return { family: css.fontFamily, size: css.fontSize, weight: css.fontWeight }
      })
      assert.match(style.family, /Geist Mono|Geist_Mono/i)
      assert.equal(style.size, '36px')
      assert.equal(style.weight, '500')
    }
    console.log('PASS consistent section title typography')
    await page.goto(base)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid')
    await page.screenshot({ path: process.env.TEMP + '/portfolio-home-desktop.png' })
    await page.setViewportSize({ width: 375, height: 900 })
    await page.screenshot({ path: process.env.TEMP + '/portfolio-home-mobile.png' })
    assert.deepEqual(errors, [])
    console.log('PASS direct links, clean homepage return, keyboard focus, no runtime errors; screenshots saved to TEMP')
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })

/** Local browser tests of built HTML/JS. Does not emulate Apache/nginx configuration. */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import puppeteer from 'puppeteer'
import { calculatorScenario } from './calculatorScenarios.mjs'
const dist = resolve('dist')
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' }
const urls = [...readFileSync(resolve(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  let file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
  if (!file.startsWith(dist + sep)) { res.writeHead(404); res.end(); return }
  if (!extname(file)) file += '.html'
  if (!existsSync(file) || !statSync(file).isFile()) { file = resolve(dist, '404.html'); res.statusCode = 404 }
  res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
  res.end(readFileSync(file))
})
let browser
try {
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const origin = 'http://127.0.0.1:' + server.address().port
  browser = await puppeteer.launch({ headless: true, executablePath: process.env.PRERENDER_BROWSER_PATH || undefined,
    args: process.env.PRERENDER_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-gpu'] : [] })
  const page = await browser.newPage()
  await page.setBypassServiceWorker(true)
  await page.setRequestInterception(true)
  page.on('request', request => request.url().startsWith(origin) || request.url().startsWith('data:') ? request.continue() : request.abort())
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const failedAssets = []
  page.on('response', response => { if (response.url().includes('/assets/') && response.status() !== 200) failedAssets.push(response.url()) })
  async function go(path) {
    const response = await page.goto(origin + path, { waitUntil: 'networkidle0' })
    await page.waitForSelector('main h1')
    return response
  }
  async function click(text) {
    const found = await page.evaluate(text => {
      const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === text)
      button?.click(); return !!button
    }, text)
    assert(found, `Missing button: ${text}`)
  }
  async function fill(selector, value) {
    await page.click(selector); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.type(value); await page.keyboard.press('Tab')
  }
  async function money(id) {
    return page.$eval(`[data-testid="${id}"]`, element => Number(element.textContent.replace(/[^\d.,-]/g, '').replace(',', '.')))
  }
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 900 })
    for (const path of urls) {
      console.log(`Checking ${width}px ${path}`)
      const response = await go(path)
      assert.equal(response.status(), 200, path)
      assert.equal(await page.$$eval('main h1', items => items.length), 1, path)
      const canonical = await page.$eval('link[rel=canonical]', element => element.href)
      assert.equal(canonical, 'https://calccenter.ru' + path)
      assert(!(await page.$eval('main', element => element.textContent.includes('Что-то пошло не так'))), `Error boundary: ${path}`)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Horizontal overflow at ${width}: ${path}`)
      await calculatorScenario(page, path, { click, fill })
      if (process.env.SMOKE_OUTPUT_DIR && ['/customs','/util-fee','/osago','/penalty','/vacation','/wallpaper'].includes(path)) { mkdirSync(process.env.SMOKE_OUTPUT_DIR, { recursive: true }); await page.screenshot({ path: resolve(process.env.SMOKE_OUTPUT_DIR, `${path.slice(1)}-${width}.png`), fullPage: true }) }
    }
    await go('/ndfl')
    await fill('form input[inputmode="decimal"]', '100 000,00')
    await click('Рассчитать')
    await page.waitForSelector('[data-testid=ndfl-tax]')
    assert.equal(await money('ndfl-tax'), 156000)
    assert.equal(await money('ndfl-net'), 1044000)
    await fill('form input[inputmode="decimal"]', '50000')
    assert.equal(await money('ndfl-tax'), 78000, 'Result must update with input')
    await click('+ Добавить ребёнка')
    await page.waitForSelector('form input[type=checkbox]')
    assert.equal(await money('ndfl-deductions'), 12600)
    assert.equal(await money('ndfl-tax'), 76362)
    await page.click('form input[type=checkbox]')
    assert.equal(await money('ndfl-deductions'), 120600)
    await fill('form input[inputmode="decimal"]', '1.2.3')
    await page.waitForSelector('[role=alert]')
    assert.equal(await page.$$eval('[data-testid=ndfl-tax]', items => items.length), 0, 'Invalid input must hide old result')
    await click('Сбросить')
    assert.equal(await page.$eval('form input[inputmode="decimal"]', element => element.value), '')
    await page.select('form select', 'dividends')
    await page.select('form label:nth-of-type(2) select', 'yearly')
    await fill('form input[inputmode="decimal"]', '6000000')
    await click('Рассчитать')
    await page.waitForSelector('[data-testid=ndfl-tax]')
    assert.equal(await money('ndfl-tax'), 852000)
    assert.equal(await money('ndfl-deductions'), 0)
    await click('EN')
    await page.waitForFunction(() => document.querySelector('h1').textContent.includes('Income Tax'))
    assert.equal(await money('ndfl-tax'), 852000)
    assert.equal(await page.$eval('html', el => el.lang), 'en')
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForFunction(() => document.querySelector('h1').textContent.includes('Income Tax'))
    assert.equal(await page.$eval('html', el => el.lang), 'en', 'Persisted language must match html lang')
    await click('RU')
    const output = process.env.SMOKE_OUTPUT_DIR
    if (output) { mkdirSync(output, { recursive: true }); await page.screenshot({ path: resolve(output, `ndfl-${width}.png`), fullPage: true }) }
    await go('/nds')
    await fill('main input[inputmode="decimal"]', '100000')
    await click('РАССЧИТАТЬ')
    assert(await page.$eval('main', el => el.textContent.includes('22 000') || el.textContent.includes('22\u00a0000')))
    await click('Извлечь НДС')
    await fill('main input[inputmode="decimal"]', '122000')
    assert(await page.$eval('main', el => /22\s000/.test(el.textContent)))
    await click('Сбросить')
    console.log(`Browser checks passed at ${width}px: ${urls.length} routes, NDFL scenarios, VAT`)
  }
  await go('/ndfl')
  await page.click('footer a[href="/credit"]')
  await page.waitForFunction(() => document.querySelector('link[rel=canonical]')?.href === 'https://calccenter.ru/credit')
  assert.equal(await page.$$eval('link[rel=canonical]', items => items.length), 1, 'No duplicate metadata after client navigation')
  assert.equal(await page.$$eval('meta[name=description]', items => items.length), 1, 'No duplicate description after client navigation')
  await go('/definitely-not-a-page')
  assert.equal(await page.$eval('meta[name=robots]', el => el.content), 'noindex, follow')
  assert.equal(await page.$$eval('link[rel=canonical]', items => items.length), 0)
  assert.equal(errors.length, 0, JSON.stringify(errors))
  assert.equal(failedAssets.length, 0, JSON.stringify(failedAssets))
  console.log('No browser exceptions or missing assets; unknown route shows noindex')
} finally {
  if (browser) await browser.close()
  await new Promise(done => server.close(done))
}

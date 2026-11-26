import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const read = path => readFileSync(resolve(path), 'utf8')
const urls = [...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])
assert(urls.length > 0, 'Sitemap must not be empty')
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs')
const appRoutes = [...read('src/App.tsx').matchAll(/<Route path="([^"*]+)"/g)].map(match => match[1])
assert.deepEqual(urls.map(url => new URL(url).pathname).sort(), appRoutes.sort(), 'Routes and sitemap differ')
const titles = new Set()
for (const url of urls) {
  const parsed = new URL(url)
  assert.equal(parsed.origin, 'https://calccenter.ru')
  assert(parsed.pathname === '/' || !parsed.pathname.endsWith('/'), `Trailing slash: ${url}`)
  const html = read(`dist/${parsed.pathname === '/' ? 'index' : parsed.pathname.slice(1)}.html`)
  assert(!/https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?/.test(html), `Build-server origin leaked into HTML: ${url}`)
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || ''
  const canonicals = [...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)]
  assert.equal(canonicals.length, 1, `Canonical count: ${url}`)
  assert(canonicals[0][0].includes(`href="${url}"`), `Canonical mismatch: ${url}`)
  const pageTitles = [...head.matchAll(/<title[^>]*>([^<]+)<\/title>/g)]
  assert.equal(pageTitles.length, 1, `Title count: ${url}`)
  assert(!titles.has(pageTitles[0][1]), `Duplicate title: ${url}`)
  titles.add(pageTitles[0][1])
  assert.equal([...head.matchAll(/<meta\b[^>]*name="description"[^>]*content="[^"]+"[^>]*>/g)].length, 1, `Description: ${url}`)
  assert(!/content="[^"]*noindex/.test(head), `Unexpected noindex: ${url}`)
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, `H1 count: ${url}`)
  assert(!html.includes('Загрузка...'), `Unfinished render: ${url}`)
  for (const target of urls) {
    assert(html.includes(`href="${new URL(target).pathname}"`), `Missing crawlable link: ${url} -> ${target}`)
  }
  for (const resource of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
    assert(existsSync(resolve('dist', '.' + resource[1])), `Missing asset: ${resource[1]}`)
  }
}
const notFound = read('dist/404.html')
assert(notFound.includes('noindex, follow'), '404 must be noindex')
assert(!notFound.includes('rel="canonical"'), '404 must not canonicalize to another page')
assert(!urls.includes('https://calccenter.ru/404'), '404 must not be in sitemap')
console.log(`SEO checks passed: ${urls.length} indexable pages, crawlable navigation, resources and 404`)

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const dist = 'website/.vitepress/dist'
const origin = 'https://hno.rexai.top'
const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8')
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url)
assert.ok(urls.includes(`${origin}/`), 'sitemap is missing the home page')
assert.equal(new Set(urls).size, urls.length, 'sitemap contains duplicate URLs')
assert.ok(urls.includes(`${origin}/guide/agent.html`), 'published documentation URL was changed')
assert.ok(urls.includes(`${origin}/blog/ai-agent-runtime-benchmark`), 'published blog canonical was changed')

for (const url of urls) {
  const { origin: actualOrigin, pathname } = new URL(url)
  assert.equal(actualOrigin, origin, url)
  const path = decodeURIComponent(pathname).slice(1)
  const file = path.endsWith('/') || !path ? `${path}index.html` : path.endsWith('.html') ? path : `${path}.html`
  const html = await readFile(join(dist, file), 'utf8')
  const canonicals = Array.from(html.split('</head>', 1)[0].matchAll(/<link rel="canonical" href="([^"]+)"/g), ([, href]) => href)
  assert.deepEqual(canonicals, [url], `canonical and sitemap disagree for ${file}`)
}

for (const prefix of ['blog/', 'zh/blog/']) {
  const html = await readFile(join(dist, prefix, 'hitl-interrupt-persist-resume.html'), 'utf8')
  assert.match(html, /<h1(?:\s|>)/, `article is missing its main heading: ${prefix}`)
}

console.log(`Verified ${urls.length} HNO sitemap URLs and canonical tags`)

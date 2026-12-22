// Regenera los PNG a partir de public/favicon.svg. Necesita Playwright con Chromium.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const svg = readFileSync('public/favicon.svg', 'utf8')
const browser = await chromium.launch()
for (const [name, size, scale] of [
  ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.86], ['apple-touch-icon', 180, 1],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<body style="margin:0;background:#515335;overflow:hidden">
    <div style="width:${size}px;height:${size}px">${svg.replace('viewBox="0 0 512 512"',
      `viewBox="${scale === 1 ? '0 0 512 512' : '-41 -82 594 594'}" preserveAspectRatio="none" width="${size}" height="${size}"`)
      .replace(/M0 (\d+)q128-(\d+) 256 0t256 0v\d+H0z/g, 'M-256 $1q128 $2 256 0t256 0t256 0t256 0v400H-256z')}</div>`)
  await page.evaluate(() => Promise.all([...document.querySelectorAll('image')].map((i) => i.decode?.())))
  await page.waitForTimeout(150)
  await page.screenshot({ path: `public/${name}.png` })
}
await browser.close()

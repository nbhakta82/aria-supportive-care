// The way a clinician goes, in a real browser, using the one-file preview as a person opens it.
//   npm run preview:file && npm run e2e            add --external to check the outside links too
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const file = pathToFileURL(resolve('preview/ARIA-supportive-care.html')).href
// Found as a package, not by a path: a check-out's work folder uses the packages of the main folder
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const problems = []
const say = (m) => problems.push(m)
const external = new Set()
const NOT_BUILT = ['#/account', '#/notifications', '#/care-tools', '#/library', '#/collaborations', '#/user-guides']
const REPO = 'https://github.com/nbhakta82/aria-supportive-care'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (m) => { if (m.type() === 'error') say(`console on ${page.url().split('#')[1]}: ${m.text()}`) })
page.on('pageerror', (e) => say(`script error on ${page.url().split('#')[1]}: ${e.message}`))

async function go(hash) {
  await page.goto(`${file}${hash}`)
  await page.waitForFunction(() => document.querySelector('main h1') && !document.querySelector('main [role="status"]')?.textContent.includes('Loading'), null, { timeout: 10000 })
  await page.waitForTimeout(60)
}

// 1. Every internal link leads to a page with something on it
const seen = new Set()
const queue = ['#/']
while (queue.length) {
  const hash = queue.shift()
  if (seen.has(hash)) continue
  seen.add(hash)
  await go(hash)
  const text = await page.locator('main').innerText()
  const bad = ['No page for this topic', 'has no part called', 'No map for this cancer', 'could not be loaded', 'not part of the prototype'].find((w) => text.includes(w))
  if (bad && !NOT_BUILT.includes(hash)) say(`${hash}: shows "${bad}"`)
  if (text.trim().length < 60) say(`${hash}: almost empty`)
  for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) {
    if (href.startsWith('#/')) queue.push(href)
    else if (href.startsWith(`${REPO}/blob/main/`)) {
      // The repository is private, so only the file's presence here can be checked
      const path = href.slice(`${REPO}/blob/main/`.length)
      if (path.startsWith('public/') && !existsSync(path)) say(`${hash}: missing file ${path}`)
    } else if (href.startsWith(REPO)) continue
    else if (href.startsWith('http')) external.add(href)
    else if (href !== '#main-content') say(`${hash}: odd link "${href}"`)
  }
}

// 2. Every box of the pathway opens its section; every line of text fits its box
const topic = '#/care-book/supportive-care/topics/methotrexate-related-nephrotoxicity'
await go(topic)
const spills = await page.evaluate(() => {
  const bad = []
  for (const t of document.querySelectorAll('.ag-flowchart-container text[data-fit]')) {
    const fit = t.getAttribute('data-fit').split(' ')
    const size = parseFloat(t.getAttribute('font-size'))
    const anchor = t.getAttribute('text-anchor') || 'start'
    for (const s of t.querySelectorAll('tspan[x]')) {
      const length = s.getComputedTextLength()
      const x = parseFloat(s.getAttribute('x'))
      const y = parseFloat(s.getAttribute('y'))
      const left = anchor === 'middle' ? x - length / 2 : x
      let low = +fit[1]
      let high = +fit[2]
      if (fit[0] === 'diamond') {
        const [cx, cy, r] = fit.slice(1).map(Number)
        const dy = Math.max(Math.abs(y - size * 0.75 - cy), Math.abs(y + size * 0.22 - cy))
        low = cx - (r - dy) + 4
        high = cx + (r - dy) - 4
      }
      if (left < low || left + length > high) bad.push(s.textContent)
    }
  }
  return bad
})
for (const line of spills) say(`pathway: the line "${line}" leaves its box`)
// A box fits its text: little room is left below it or beside it (svg units, the page at full width)
const loose = await page.evaluate(() => {
  const svg = document.querySelector('.ag-flowchart-container svg')
  const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width
  const boxes = [
    ...[...svg.querySelectorAll('[data-panel]')].map((g) => [g.dataset.panel, g.querySelector('path'), g]),
    ...[...svg.querySelectorAll('g[id^="NODE_NOTE"], g[id^="NODE_ADAPT"]')].map((g) => [g.id, g.querySelector('rect'), g])
  ]
  return boxes.flatMap(([id, shape, group]) => {
    const box = shape.getBoundingClientRect()
    const lines = [...group.querySelectorAll('tspan')].filter((s) => s.textContent.trim()).map((s) => s.getBoundingClientRect())
    const below = Math.round((box.bottom - Math.max(...lines.map((r) => r.bottom))) / scale)
    const beside = Math.round((box.right - Math.max(...lines.map((r) => r.right))) / scale)
    return below < 6 || below > 32 || beside > 70 ? [`${id}: ${below} below, ${beside} beside`] : []
  })
})
for (const box of loose) say(`pathway: a box does not fit its text (${box})`)
const boxes = await page.locator('.ag-flowchart-container [data-opens]').evaluateAll((all) => all.map((g) => [g.id, g.getAttribute('data-opens')]))
for (const [id, code] of boxes) {
  await go(topic)
  await page.locator(`[id="${id}"]`).click()
  await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => say(`pathway box ${id} did not open ${code}`))
}
await go(topic)
await page.locator(`[id="${boxes[0][0]}"]`).focus()
await page.keyboard.press('Enter')
if (!page.url().endsWith(`/${boxes[0][1].toLowerCase()}`)) say('the pathway does not work from the keyboard')
await page.setViewportSize({ width: 390, height: 740 })
for (const [id, code] of boxes) {
  await go(topic)
  await page.locator(`[id="${id}"]`).click()
  await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(150)
  const seen = await page.locator('.ag-content h2').evaluate((h) => h.getBoundingClientRect().top >= 0 && h.getBoundingClientRect().bottom <= innerHeight)
  if (!seen) say(`on a phone, pathway box ${id} opens ${code} with its heading off the screen`)
}
await page.setViewportSize({ width: 1440, height: 900 })

// 3. Widths, and accessibility of each kind of page
const kinds = ['#/', '#/care-book/supportive-care', '#/care-book/supportive-care/topics', topic, `${topic}/before`, `${topic}/delayed`,
  `${topic}/references`, '#/care-book/supportive-care/by-cancer', '#/care-book/supportive-care/by-cancer/acute-lymphoblastic-leukemia',
  '#/care-book/supportive-care/tools', '#/review']
mkdirSync('.cache/shots', { recursive: true })
for (const width of [1440, 1024, 390]) {
  await page.setViewportSize({ width, height: 900 })
  for (const [n, hash] of kinds.entries()) {
    await go(hash)
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (wide > 1) say(`${width}px ${hash}: the page scrolls sideways by ${wide}px`)
    writeFileSync(`.cache/shots/${width}-${n}.png`, await page.screenshot({ fullPage: true }))
    if (width === 1024) continue
    await page.addScriptTag({ content: axe })
    const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
      .filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id} on ${v.nodes.length}: ${v.nodes[0].target.join(' ')}`))
    for (const f of found) say(`${width}px ${hash}: accessibility ${f}`)
  }
}

// 4. The "About this guidance" window opens and closes
await page.setViewportSize({ width: 1440, height: 900 })
await go(topic)
await page.getByRole('button', { name: 'About this guidance' }).click()
if (!await page.locator('dialog[open]').count()) say('the About window did not open')
await page.keyboard.press('Escape')
if (await page.locator('dialog[open]').count()) say('the About window did not close with Escape')

await browser.close()

if (process.argv.includes('--external')) {
  for (const url of external) {
    const answer = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }).catch((e) => ({ status: e.message }))
    if (answer.status !== 200) say(`outside link ${url}: ${answer.status}`)
  }
}

console.log(`${seen.size} pages followed, ${boxes.length} pathway boxes clicked, ${external.size} outside links`)
if (problems.length) {
  console.log([...new Set(problems)].join('\n'))
  process.exit(1)
}
console.log('Journey passed.')

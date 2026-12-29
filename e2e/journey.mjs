// The way a clinician goes, in a real browser, using the one-file preview as a person opens it.
//   npm run preview:file && npm run e2e            add --external to check the outside links too
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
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
// No animated scrolling, so that where a page lands can be measured at once
await page.emulateMedia({ reducedMotion: 'reduce' })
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
      // A file of this project on GitHub: check that it is here, without asking the network
      const path = href.slice(`${REPO}/blob/main/`.length).split('#')[0] // a PDF may be opened at a page
      if (path.startsWith('public/') && !existsSync(path)) say(`${hash}: missing file ${path}`)
    } else if (href.startsWith(REPO)) continue
    else if (href.startsWith('http')) external.add(href)
    else if (href !== '#main-content') say(`${hash}: odd link "${href}"`)
  }
}

// 2. Every topic with a pathway: every box opens its section; every line of text fits its box
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const topics = readdirSync('content').filter((k) => existsSync(`content/${k}/topic.json`)).map((k) => read(`content/${k}/topic.json`))
  .map((t) => ({ ...t, address: `#/care-book/supportive-care/topics/${t.slug}` }))
let clicked = 0
for (const { address: topic, name } of topics.filter((t) => t.stage === 'pathway')) {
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
  for (const line of spills) say(`${name}: the line "${line}" leaves its box`)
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
  for (const box of loose) say(`${name}: a box does not fit its text (${box})`)
  const boxes = await page.locator('.ag-flowchart-container [data-opens]').evaluateAll((all) => all.map((g) => [g.id, g.getAttribute('data-opens')]))
  for (const [id, code] of boxes) {
    await go(topic)
    await page.locator(`[id="${id}"]`).click()
    await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => say(`${name}: box ${id} did not open ${code}`))
  }
  await go(topic)
  await page.locator(`[id="${boxes[0][0]}"]`).focus()
  await page.keyboard.press('Enter')
  if (!page.url().endsWith(`/${boxes[0][1].toLowerCase()}`)) say(`${name}: the pathway does not work from the keyboard`)
  clicked += boxes.length
  await page.setViewportSize({ width: 390, height: 740 })
  // On a phone the boxes stand as a list: all of them, readable, each opening its section
  await go(topic)
  const drawing = read(`content/${topics.find((t) => t.address === topic).key}/pathway.json`)
  const cards = await page.locator('.ag-sc-step').count()
  if (cards !== drawing.nodes.length) say(`${name}: on a phone the list has ${cards} of ${drawing.nodes.length} boxes`)
  const small = await page.locator('.ag-sc-step').evaluateAll((all) => Math.min(...all.flatMap((c) => [c, ...c.querySelectorAll('p, h3, button, a')]).map((e) => parseFloat(getComputedStyle(e).fontSize))))
  if (small < 14) say(`${name}: on a phone the list has text of ${small} px`)
  for (const [id, code] of boxes) {
    await go(topic)
    await page.locator(`[id="step-${id}"] h3 button`).click()
    await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => say(`${name}: on a phone, card ${id} did not open ${code}`))
    await page.waitForTimeout(150)
    const inView = await page.locator('.ag-content h2').evaluate((h) => h.getBoundingClientRect().top >= 0 && h.getBoundingClientRect().bottom <= innerHeight)
    if (!inView) say(`${name}: on a phone, card ${id} opens ${code} with its heading off the screen`)
  }
  // The whole drawing stays one tap away
  const showDrawing = async () => {
    await go(topic)
    const button = page.getByRole('button', { name: 'Show the whole drawing' })
    if (await button.count()) await button.click()
  }
  await showDrawing()
  const drawn = await page.locator('.ag-flowchart-container svg').evaluate((svg) => svg.getBoundingClientRect().width)
  if (drawn > 390 || drawn < 330) say(`${name}: on a phone the drawing is ${Math.round(drawn)} px wide`)
  for (const [id, code] of boxes) {
    await showDrawing()
    await page.locator(`[id="${id}"]`).click()
    await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(150)
    const inView = await page.locator('.ag-content h2').evaluate((h) => h.getBoundingClientRect().top >= 0 && h.getBoundingClientRect().bottom <= innerHeight)
    if (!inView) say(`${name}: on a phone, box ${id} opens ${code} with its heading off the screen`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  // The words under a card open it too; its section points at the guideline's words; Back returns to the box
  let pointed = 0
  for (const [id, code] of boxes) {
    await go(topic)
    const panel = page.locator(`[data-panel="${id}"]`)
    if (!await panel.count()) continue
    await panel.click()
    await page.waitForURL((url) => url.hash.endsWith(`/${code.toLowerCase()}`), { timeout: 5000 }).catch(() => say(`${name}: the words under ${id} do not open ${code}`))
    await page.waitForTimeout(150)
    pointed += await page.locator('.ag-sc-at').count()
    await page.goBack()
    await page.waitForTimeout(300)
    const returned = await page.locator(`[id="${id}"]`).evaluate((b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && document.activeElement === b })
    if (!returned) say(`${name}: Back does not return to box ${id}`)
  }
  if (!pointed) say(`${name}: no section points at the words of the box that opened it`)
}

// From one topic to another: from the landing page, from the list, and from inside a topic
for (const t of topics) {
  if (!seen.has(t.address)) say(`${t.name}: no link leads to it`)
  await go(t.address)
  for (const other of topics.filter((o) => o !== t)) {
    await go(t.address)
    await page.getByText('Other topics', { exact: true }).click()
    await page.locator('.topic-switch__list').getByRole('link', { name: other.name, exact: true }).click()
    await page.waitForURL((url) => url.hash === other.address, { timeout: 5000 }).catch(() => say(`${t.name}: "Other topics" does not lead to ${other.name}`))
  }
}
await page.setViewportSize({ width: 390, height: 740 })
for (const t of topics.length > 1 ? topics : []) {
  await go(t.address)
  await page.getByText('Other topics', { exact: true }).click()
  const box = await page.locator('.topic-switch__list').boundingBox()
  if (box.x < 0 || box.x + box.width > 390) say(`${t.name}: the list of other topics is off the screen on a phone`)
}
await page.setViewportSize({ width: 1440, height: 900 })
const topic = topics[0].address

// 3. Widths, and accessibility of each kind of page
const kinds = ['#/', '#/care-book/supportive-care', '#/care-book/supportive-care/topics', `${topics.find((t) => t.key === 'METH_SUPP').address}/delayed`,
  ...topics.flatMap((t) => [t.address, `${t.address}/${t.tabs[1].sections[0].code.toLowerCase()}`, `${t.address}/${t.tabs[2].sections[0].code.toLowerCase()}`, `${t.address}/references`]), '#/care-book/supportive-care/by-cancer', '#/care-book/supportive-care/by-cancer/acute-lymphoblastic-leukemia',
  '#/care-book/supportive-care/tools', '#/review', '#/left-out']
mkdirSync('.cache/shots', { recursive: true })
await page.mouse.move(0, 0) // or a button under the mouse is measured halfway through its change of color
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

console.log(`${seen.size} pages followed, ${clicked} pathway boxes clicked in ${topics.length} topics, ${external.size} outside links`)
if (problems.length) {
  console.log([...new Set(problems)].join('\n'))
  process.exit(1)
}
console.log('Journey passed.')

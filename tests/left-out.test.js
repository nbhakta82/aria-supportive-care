// @vitest-environment jsdom
// The page "What the drawings leave out" of the test site, reached as a person reaches it. Every expectation comes from
// left-out.json, which tests_tools/test_pipeline.py compares with what pipeline/gaps.py writes.
import { flushPromises, mount } from '@vue/test-utils'
import { expect, test, vi } from 'vitest'
import list from '../src/host/left-out.json'
import LeftOutStrip from '../src/host/LeftOutStrip.vue'
import { TOPICS } from '../src/supportive/index.js'

const KINDS = { never: 'Never give', stop: 'Stop or hold', escalate: 'When to escalate', time: 'Time limits', dose: 'Dose limits', other: 'Other' }

document.body.innerHTML = '<div id="app"></div>'
location.hash = '#/'
window.scrollTo = () => {} // the router scrolls up on a new page; jsdom cannot
await import('../src/host/main.js')
const router = document.querySelector('#app').__vue_app__.config.globalProperties.$router

async function go(path) {
  await router.push(path)
  for (let i = 0; i < 5; i++) {
    await flushPromises()
    await vi.dynamicImportSettled()
    await new Promise((r) => setTimeout(r, 5))
  }
  return document.querySelector('#main-content')
}
const all = (root, selector) => [...root.querySelectorAll(selector)]
const sections = (main) => all(main, 'section[data-topic]')

test('the home page, the header and the question form lead to the list', async () => {
  const home = await go('/')
  expect(home.querySelector('a[href="#/left-out"]').textContent).toBe('What the drawings leave out')
  expect(document.querySelector('header a[href="#/left-out"]').textContent).toBe('What the drawings leave out')
  const form = await go('/review')
  expect(form.querySelector('a[href="#/left-out"]').textContent).toBe('What the drawings leave out')
})

test('it says at the top that it is no form and where lines are marked', async () => {
  const main = await go('/left-out')
  const top = [...main.querySelector('.left-out').children].slice(0, 3).map((e) => e.textContent)
  expect(top).toEqual(['What the drawings leave out', 'For expert review only. Not for clinical use.',
    'This is a list for the team to be aware of, not a form: nothing can be answered here. Marking is done in a Word table (a Word file of the same lines): see the foot of this page.'])
  // The page is long: the Feedback button must not lie over its text
  expect(document.querySelector('.ag-feedback').classList).toContain('ag-feedback--in-flow')
})

test('every topic and every line is on the page, by kind of warning in the set order', async () => {
  const main = await go('/left-out')
  expect(document.title).toBe('What the drawings leave out | ARIA Guide prototype')
  expect(main.textContent).toContain('For expert review only. Not for clinical use.')
  expect(main.textContent).toContain(`List version: ${list.version}`)
  for (const paragraph of list.about.split('\n\n')) expect(all(main, '.s-card p').map((p) => p.textContent)).toContain(paragraph)
  expect(sections(main).map((s) => s.dataset.topic)).toEqual(list.topics.map((t) => t.slug))
  for (const [n, topic] of list.topics.entries()) {
    const section = sections(main)[n]
    expect(section.querySelector('h2').textContent).toBe(`${topic.name}: ${topic.lines.length} lines`)
    expect(section.textContent).toContain(topic.cpr)
    expect(section.querySelector(`a[href="#/care-book/supportive-care/topics/${topic.slug}"]`)).not.toBeNull()
    const kinds = Object.keys(KINDS).map((kind) => [kind, topic.lines.filter((l) => l.kind === kind)]).filter(([, lines]) => lines.length)
    // A heading must say that these are left out, and of which CPR: never read as the site's advice
    const headings = kinds.map(([kind, lines]) => `${topic.name}, left out of the drawing: ${KINDS[kind].toLowerCase()} (${lines.length})`)
    expect(all(section, 'h3').map((h) => h.textContent)).toEqual(headings)
    const tables = all(section, 'table')
    kinds.forEach(([kind, lines], k) => {
      const rows = all(tables[k], 'tbody tr').map((row) => [row.querySelector('.number'), ...[...row.cells].slice(1, 4)].map((c) => c.textContent))
      expect(rows).toEqual(lines.map((l) => [String(l.number), l.say, expect.stringContaining(`Page ${l.page}`), l.quote]))
      // A line read alone on a phone names its CPR and kind; a screen reader is not told twice
      expect(all(tables[k], 'tbody th [aria-hidden="true"]').map((w) => w.textContent)).toEqual(lines.map(() => `${topic.name} · ${KINDS[kind].toLowerCase()} · line `))
      const notes = all(tables[k], 'tbody tr').map((row) => [...row.cells[4].childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim())
      expect(notes).toEqual(lines.map((l) => (l.not_drawn === 'missing' ? '' : l.not_drawn)))
      expect(all(tables[k], 'tbody blockquote').length).toBe(lines.length)
    })
    expect(all(section, 'tbody tr').length).toBe(topic.lines.length)
    // Every link of a line opens this topic's CPR at its page
    const links = all(section, 'tbody a').map((a) => a.getAttribute('href'))
    expect(links).toEqual(kinds.flatMap(([, lines]) => lines).map((l) => expect.stringMatching(new RegExp(`cpr/${topic.key}\\.pdf#page=${l.page}$`))))
  }
})

test('a line that says "this child" describes its made-up case, and no other line does', async () => {
  const main = await go('/left-out')
  const lines = list.topics.flatMap((t) => t.lines)
  const meant = lines.filter((l) => /this child/i.test(`${l.say} ${l.quote} ${l.not_drawn}`))
  expect(meant.length).toBeGreaterThan(0)
  const shown = all(main, 'tbody .case')
  expect(shown.map((c) => c.textContent).sort()).toEqual(meant.map((l) => `Made-up case ${l.case.id}: ${l.case.child}`).sort())
  for (const c of shown) expect(c.closest('tr').textContent.replace(c.textContent, '')).toMatch(/this child/i)
})

test('a chosen topic is named at the top of the page, with the way back to all', async () => {
  for (const topic of list.topics) {
    const main = await go(`/left-out?topic=${topic.slug}`)
    const [title, showing] = main.querySelector('.left-out').children
    expect(title.textContent).toBe(`What the drawings leave out: ${topic.name}`)
    expect(showing.textContent).toBe(`Showing ${topic.name} only, ${topic.lines.length} lines. Show all topics`)
    expect(showing.querySelector('a').getAttribute('href')).toBe('#/left-out')
    expect(document.title).toBe(`What the drawings leave out: ${topic.name} | ARIA Guide prototype`)
  }
  const main = await go('/left-out')
  expect(main.querySelector('h1').textContent).toBe('What the drawings leave out')
  expect(main.textContent).not.toContain('Show all topics')
})

test('?topic= shows that topic only, and an unknown one shows all', async () => {
  for (const topic of list.topics) {
    const main = await go(`/left-out?topic=${topic.slug}`)
    expect(sections(main).map((s) => s.dataset.topic)).toEqual([topic.slug])
    expect(all(main, 'tbody tr').length).toBe(topic.lines.length)
    expect(all(main, 'nav a[aria-current]').map((a) => a.getAttribute('href'))).toEqual([`#/left-out?topic=${topic.slug}`])
  }
  const main = await go('/left-out?topic=no-such-topic')
  expect(sections(main).length).toBe(list.topics.length)
  expect(all(main, 'nav a[aria-current]').map((a) => a.getAttribute('href'))).toEqual(['#/left-out'])
})

const strip = () => document.querySelector('#main-content .left-out-strip')

test('above each drawing a strip counts the lines of that topic and leads to them', async () => {
  for (const topic of list.topics) {
    const main = await go(`/care-book/supportive-care/topics/${topic.slug}`)
    expect(main.firstElementChild).toBe(strip())
    expect(strip().querySelector('[role="note"]').getAttribute('aria-label')).toBe('What this pathway leaves out')
    expect(strip().textContent).toContain(`AI helpers listed ${topic.lines.length} lines of the ${topic.name} CPR that this pathway leaves out`)
    expect(strip().textContent).toContain('Not checked by a clinician')
    expect(strip().querySelector('a').getAttribute('href')).toBe(`#/left-out?topic=${topic.slug}`)
  }
})

test('no strip on the text pages of a topic or on any other page', async () => {
  const slug = list.topics[0].slug
  for (const path of [`/care-book/supportive-care/topics/${slug}/references`, '/', '/care-book/supportive-care', '/review', '/left-out']) {
    await go(path)
    expect(strip(), path).toBeNull()
  }
})

test('a topic without lines, or shown as text only, gets no strip', async () => {
  const slug = list.topics[0].slug
  await go(`/care-book/supportive-care/topics/${slug}`)
  const show = (lines) => mount(LeftOutStrip, { props: { list: { topics: [{ slug, lines }] } }, global: { plugins: [router] } })
  expect(show([{}]).text()).toContain(`listed 1 line of the ${list.topics[0].name} CPR`)
  expect(show([]).find('.left-out-strip').exists()).toBe(false)
  expect(mount(LeftOutStrip, { props: { list: { topics: [] } }, global: { plugins: [router] } }).find('.left-out-strip').exists()).toBe(false)
  const topic = TOPICS.find((t) => t.slug === slug)
  const stage = topic.stage
  topic.stage = 'text'
  try {
    expect(show([{}]).find('.left-out-strip').exists()).toBe(false)
  } finally {
    topic.stage = stage
  }
})

test('nothing can be answered: the list has no form control', async () => {
  for (const path of ['/left-out', `/left-out?topic=${list.topics[0].slug}`]) {
    const main = await go(path)
    expect(all(main, 'tbody tr').length).toBeGreaterThan(0)
    expect(all(main, 'input, textarea, select, button, form, [contenteditable], [role="radio"], [role="checkbox"]')).toEqual([])
  }
})

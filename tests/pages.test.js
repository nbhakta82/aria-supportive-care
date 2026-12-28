// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, test, vi } from 'vitest'
import { BASE, TOPICS, createSupportiveCare } from '../src/supportive/index.js'
import { toHtml } from '../src/supportive/engine/text.js'

const topicPath = `${BASE}/topics/methotrexate-related-nephrotoxicity`

async function open(path, options) {
  const pages = createSupportiveCare({ preview: true, ...options })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<p/>' } }, ...pages.routes] })
  router.push(path)
  await router.isReady()
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router, pages] }, attachTo: document.body })
  await settle()
  return { wrapper, router }
}
// Views and documents load when first asked for: wait for the loading itself, not for a fixed time, which a busy
// computer overruns
const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await flushPromises()
    await vi.dynamicImportSettled()
    await new Promise((r) => setTimeout(r, 5))
  }
}

test('the landing page has the three boxes, without the care plan box of survivorship', async () => {
  const { wrapper } = await open(BASE)
  const tiles = wrapper.findAll('.ag-sc-tile strong').map((t) => t.text())
  expect(tiles).toEqual(['Browse supportive care guidance', 'View supportive care by cancer', 'Tools and resources'])
  wrapper.unmount()
})

test('a box of the pathway opens its section, also with the keyboard', async () => {
  const { wrapper, router } = await open(topicPath)
  const boxes = wrapper.findAll('.ag-flowchart-container [data-opens]')
  expect(boxes.length).toBeGreaterThan(10)
  await boxes.find((b) => b.attributes('data-opens') === 'GLUCARPIDASE').trigger('keydown', { key: 'Enter' })
  await settle()
  expect(router.currentRoute.value.path).toBe(`${topicPath}/glucarpidase`)
  expect(wrapper.find('.ag-content h2').text()).toBe('Glucarpidase')
  expect(wrapper.find('.ag-content table').text()).toContain('>30')
  expect(wrapper.find('.ag-sc-review').text()).toContain('folinic acid')
  wrapper.unmount()
})

test.each(TOPICS.filter((t) => t.stage === 'pathway'))('$name: every box of the pathway and every tab leads to a section with text', async (t) => {
  const topicPath = `${BASE}/topics/${t.slug}`
  const { wrapper, router } = await open(topicPath)
  const codes = new Set(wrapper.findAll('.ag-flowchart-container [data-opens]').map((b) => b.attributes('data-opens')))
  for (const code of [...codes, 'RESOURCES', 'REFERENCES']) {
    await router.push(`${topicPath}/${code.toLowerCase()}`)
    await settle()
    expect(wrapper.find('.ag-content').text().length, code).toBeGreaterThan(40)
    expect(wrapper.text(), code).not.toContain('has no part called')
  }
  wrapper.unmount()
})

test('a topic with only high-income review shows text and no pathway', async () => {
  const topic = TOPICS.find((t) => t.key === 'METH_SUPP')
  const stage = topic.stage
  topic.stage = 'text'
  try {
    const { wrapper } = await open(topicPath)
    expect(wrapper.find('.ag-flowchart-container').exists()).toBe(false)
    expect(wrapper.find('.ag-content h2').text()).toBe('Background and Definition(s)')
    wrapper.unmount()
  } finally {
    topic.stage = stage
  }
})

test('topics that are ready stand first in the list, each with its own link', async () => {
  const { wrapper } = await open(`${BASE}/topics`)
  const links = wrapper.findAll('main a, .ag-sc a').map((a) => a.attributes('href')).filter((h) => h.includes('/topics/'))
  expect(links.slice(0, TOPICS.length)).toEqual(TOPICS.map((t) => `${BASE}/topics/${t.slug}`))
  expect(wrapper.findAll('.ag-sc-new')).toHaveLength(TOPICS.length)
  wrapper.unmount()
})

test.each(TOPICS)('from $name every other topic is one step away', async (t) => {
  const { wrapper } = await open(`${BASE}/topics/${t.slug}`)
  const links = wrapper.findAll('.topic-switch a').map((a) => a.attributes('href'))
  for (const other of TOPICS) expect(links.includes(`${BASE}/topics/${other.slug}`), other.name).toBe(other !== t)
  wrapper.unmount()
})

test('bullets of a fourth level are shown', async () => {
  const { wrapper } = await open(`${BASE}/topics/sepsis/nutrition`)
  expect(wrapper.find('.ag-content li li li li').text()).toContain('Escalating or high-dose vasoactive support')
  wrapper.unmount()
})

test('an unknown topic or part says so instead of showing something else', async () => {
  const { wrapper, router } = await open(`${BASE}/topics/no-such-topic`)
  expect(wrapper.text()).toContain('No page for this topic')
  await router.push(`${topicPath}/nothing`)
  await settle()
  expect(wrapper.text()).toContain('has no part called "nothing"')
  wrapper.unmount()
})

test('text from documents cannot add its own markup', () => {
  expect(toHtml('<img src=x onerror=alert(1)> **>50%** m^2^ [t](javascript:alert(1))')).toBe(
    '&lt;img src=x onerror=alert(1)&gt; <strong>&gt;50%</strong> m<sup>2</sup> [t](javascript:alert(1))')
})

test('a link whose words are its own address is one link, and a bare address is still a link', () => {
  const html = toHtml('Tool ([https://mtxpk.org/](https://mtxpk.org/)) and https://mtx.stjude.org/')
  expect(html.match(/<a /g)).toHaveLength(2)
  expect(html).not.toContain('[')
  expect(html).not.toContain('](')
})

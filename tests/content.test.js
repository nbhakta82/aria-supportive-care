import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { checkAll, checkCases, checkPathway } from '../scripts/check-content.mjs'
import { checkGeometry } from '../scripts/pathway.mjs'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const topic = read('content/METH_SUPP/topic.json')
const cpr = read('sources/METH_SUPP/cpr.json')
const pathway = read('content/METH_SUPP/pathway.json')
const sections = new Set(topic.tabs.flatMap((t) => t.sections.map((s) => s.code)))

test('the content of every topic passes its checks', () => {
  expect(checkAll()).toEqual([])
})

test('a number that the CPR does not say, and a box that opens nothing, are caught', () => {
  const planted = structuredClone(pathway)
  const fluids = planted.nodes.find((n) => n.body?.some((l) => l.includes('200 mL')))
  fluids.body = fluids.body.map((l) => l.replace('200 mL', '250 mL'))
  planted.nodes.find((n) => n.opens === 'AKI').opens = 'NOWHERE'
  const problems = checkPathway(planted, cpr, sections).join('\n')
  expect(problems).toContain('the number 250 is not in the CPR')
  expect(problems).toContain('"NOWHERE", which is not a section')
})

test('every box of the CPR flowchart is in the pathway', () => {
  const said = pathway.nodes.map((n) => [...n.lines, ...(n.body || [])].join(' ')).join(' ').replace(/[•↑*†]/g, '').replace(/\s+/g, ' ').toLowerCase()
  for (const words of ['is plasma mtx measured?', 'administer glucarpidase within 60 hours', 'increase fluid rate to 200 ml/m²/hour',
    'is the patient anuric?', 'is hemodialysis or peritoneal dialysis available?', 'reduce fluid rate, consult with nephrologist',
    'continue to monitor mtx levels (if available) and scr', 'is glucarpidase available?', 'higher than expected and scr >50%']) {
    expect(said, words).toContain(words)
  }
})

const drawn = readdirSync('content').filter((key) => existsSync(`content/${key}/pathway.json`))

test.each(drawn)('%s: boxes do not overlap and no line runs through a box', (key) => {
  expect(checkGeometry(read(`content/${key}/pathway.json`), read(`content/${key}/topic.json`))).toEqual([])
})

test.each(drawn)('%s: every question has a Yes and a No, and every box can be reached', (key) => {
  const { nodes, edges } = read(`content/${key}/pathway.json`)
  for (const q of nodes.filter((n) => n.kind === 'decision')) {
    expect(edges.filter((e) => e.from === q.id && e.style !== 'leader').map((e) => e.label).sort(), q.id).toEqual(['No', 'Yes'])
  }
  // A note that explains a * or † in the drawing stands by itself
  for (const n of nodes.filter((n) => n.kind !== 'text' && !/^[*†]/.test(n.lines[0]))) expect(edges.some((e) => e.from === n.id || e.to === n.id), n.id).toBe(true)
})

test('the README names every topic with its stage, guideline version and link', () => {
  const readme = readFileSync('README.md', 'utf8')
  for (const key of readdirSync('content').filter((k) => existsSync(`content/${k}/topic.json`))) {
    const t = read(`content/${key}/topic.json`)
    const row = readme.split('\n').find((line) => line.startsWith(`| ${t.name} |`)) || ''
    expect(row, t.name).toContain(t.stage === 'pathway' ? 'Pathway and text' : 'Text')
    expect(row, t.name).toContain(read(`content/${key}/cpr-info.json`).version)
    expect(row, t.name).toContain(`/topics/${t.slug}`)
  }
})

test('a patient case fails when the child cannot reach the warning', () => {
  const box = (id, kind, line) => ({ id, kind, lines: [line] })
  const drawing = {
    nodes: [box('start', 'title', 'Topic'), box('met', 'decision', 'Criteria met?'), box('yes', 'section', 'Hold the drug now'), box('no', 'note', 'Keep watching')],
    edges: [{ from: 'start', to: 'met' }, { from: 'met', to: 'yes', label: 'Yes' }, { from: 'met', to: 'no', label: 'No' }]
  }
  const guideline = { meta: { title: 'Topic' }, blocks: [{ kind: 'p', text: 'Hold the drug if the enzyme is high.' }], figureBoxes: [] }
  const run = (answers, drawn = 'Hold the drug', start) => checkCases(drawing, guideline, {
    entry: 'start',
    cases: [{ id: 'C1', child: 'high enzyme only', start, answers, must: [{ quote: 'Hold the drug', box: 'yes', drawn }] }]
  }).join('\n')
  expect(run({ met: 'Yes' })).toBe('')
  expect(run({ met: 'No' })).toContain('the child never reaches box yes')
  expect(run({ met: 'No' }, 'Hold the drug', 'yes')).toContain('not the start of a block that stands apart')
  expect(run({})).toContain('does not answer it')
  expect(run({ met: 'Yes' }, 'Stop the drug')).toContain('does not say "Stop the drug"')
  drawing.nodes.push(box('loose', 'section', 'Remove the line'), box('other', 'section', 'Then'))
  drawing.edges.push({ from: 'loose', to: 'other' }, { from: 'other', to: 'loose' })
  expect(run({ met: 'Yes' })).toContain('nothing leads into box loose')
})

test('every question for experts belongs to a topic', () => {
  const keys = readdirSync('content').filter((k) => existsSync(`content/${k}/topic.json`))
  const items = read('src/host/review-form.json').items
  for (const item of items) expect(keys, item.id).toContain(item.topic)
  expect(new Set(items.map((i) => i.number)).size).toBe(items.length)
})

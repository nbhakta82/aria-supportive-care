import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { checkAll, checkPathway } from '../scripts/check-content.mjs'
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

test('boxes do not overlap and no line runs through a box', () => {
  expect(checkGeometry(pathway, topic)).toEqual([])
})

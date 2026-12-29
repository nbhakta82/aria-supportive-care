// The list of what readers are told differently (scripts/clinical-effect.mjs, RULES.md R10), on made-up data.
import { expect, test } from 'vitest'
import { baseOf, compare } from '../scripts/clinical-effect.mjs'

const path = 'content/X/pathway.json'
const box = (id, lines, more) => ({ id, kind: 'section', x: 0, y: 0, w: 100, h: 40, lines: [lines], opens: 'X', source: 'p.1: "made up"', ...more })
const drawing = () => ({
  width: 500,
  height: 500,
  nodes: [
    box('q', 'Symptoms?', { kind: 'decision' }),
    box('hold', 'Acute care', { body: ['Give fluids and', 'watch closely.'], bodyH: 30 }),
    box('watch', 'Monitoring')
  ],
  edges: [
    { from: 'q', to: 'hold', label: 'Yes', labelAt: [1, 1], points: [[0, 0], [0, 9]] },
    { from: 'q', to: 'watch', label: 'No', labelAt: [2, 2], points: [[0, 0], [9, 0]] }
  ]
})
const changed = (change) => {
  const now = drawing()
  change(now)
  return compare({ [path]: JSON.stringify(drawing()) }, { [path]: JSON.stringify(now) })
}
const silent = 'No sentence that a reader sees has changed.'

test('new words under a box are listed when its heading stays', () => {
  const report = changed((d) => { d.nodes[1].body.push('Hold asparaginase.') })
  expect(report).toContain('- removed: pathway box hold (section): Acute care | under the box: Give fluids and watch closely. -> X')
  expect(report).toContain('- added: pathway box hold (section): Acute care | under the box: Give fluids and watch closely. Hold asparaginase. -> X')
})

test('an arrow that leads elsewhere, or changes from Yes to No, is listed', () => {
  const pointed = changed((d) => { d.edges[0].to = 'watch' })
  expect(pointed).toContain('- removed: arrow: Symptoms? -> Acute care (Yes)')
  expect(pointed).toContain('- added: arrow: Symptoms? -> Monitoring (Yes)')
  const answered = changed((d) => { d.edges[0].label = 'No' })
  expect(answered).toContain('- removed: arrow: Symptoms? -> Acute care (Yes)')
  expect(answered).toContain('- added: arrow: Symptoms? -> Acute care (No)')
})

test('an arrow between boxes with the same words is told apart by its box', () => {
  const twins = drawing()
  twins.nodes[2].lines = ['Acute care']
  const moved = structuredClone(twins)
  moved.edges[0].to = 'watch'
  expect(compare({ [path]: JSON.stringify(twins) }, { [path]: JSON.stringify(moved) })).toContain('- added: arrow: Symptoms? -> Acute care [watch] (Yes)')
})

test('a new layout alone is not listed', () => {
  expect(changed((d) => {
    d.width = 900
    Object.assign(d.nodes[1], { x: 50, y: 60, w: 200, h: 90, bodyH: 44, body: ['Give fluids', 'and watch', 'closely.'] })
    d.nodes[0].lines = ['Symptoms?', '']
    Object.assign(d.edges[0], { style: 'flow', labelAt: [7, 7], points: [[3, 3], [3, 30]] })
  })).toBe(silent)
})

test('a changed source is listed as the source, not as words of the box', () => {
  const report = changed((d) => { d.nodes[2].source = 'p.2: "other"' })
  expect(report).toContain('- added: source of pathway box watch (the page and quote behind it, not words of the box): p.2: "other"')
  expect(report).not.toContain('- added: pathway box')
})

test('a file that is gone is listed as removed', () => {
  const document = 'content/X/documents/CARE.json'
  const report = compare({ [document]: JSON.stringify({ description: 'Hold the drug.' }), [path]: JSON.stringify(drawing()) }, {})
  expect(report).toContain(`### ${document}\n- removed: the whole file\n- removed: Hold the drug.`)
  expect(report).toContain('- removed: arrow: Symptoms? -> Monitoring (No)')
})

test('a file that comes or goes is named also when the list reads no sentence in it', () => {
  const entry = 'content/X/documents/CAREBOOK_ENTRY.json'
  const files = { [entry]: JSON.stringify({ itemName: 'Made up' }) }
  expect(compare(files, {})).toBe(`\n### ${entry}\n- removed: the whole file\n\n1 sentences differ.`)
  expect(compare({}, files)).toBe(`\n### ${entry}\n- added: a new file\n\n1 sentences differ.`)
  expect(compare(files, files)).toBe(silent)
})

test('without --base the comparison is with origin/main', () => {
  expect(baseOf(['/usr/bin/node', 'scripts/clinical-effect.mjs'])).toBe('origin/main')
  expect(baseOf(['/usr/bin/node', 'scripts/clinical-effect.mjs', '--base', 'abc123'])).toBe('abc123')
})

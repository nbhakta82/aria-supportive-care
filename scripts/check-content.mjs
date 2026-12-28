// Checks the content of every topic. A change that fails here would show a wrong or broken page.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { drawPathway } from './pathway.mjs'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))

/** The words of a CPR block or a box without marks, for comparing: lower case, one space, plain quotes and signs. */
export const bare = (text) => String(text)
  .replace(/\[((?:[^\[\]]|\[[^\]]*\])*)\]\([^)]*\)/g, '$1')
  .replace(/\^\[[\d,–-]+\]\^/g, '')
  .replace(/\*\*|\^|[•↑]/g, '')
  .replace(/ \/ |; /g, ' ')
  .replace(/[’‘]/g, "'").replace(/[–—‑‐]/g, '-')
  .replace(/\s+/g, ' ').replace(/ \?/g, '?').trim().toLowerCase()

export const cprWords = (cpr) => bare([
  cpr.meta.title,
  ...cpr.blocks.flatMap((b) => (b.kind === 'table' ? b.rows.map((r) => r.map((c) => c.text).join(' ')) : [b.text])),
  ...cpr.figureBoxes
].join('\n'))

/** Numbers with their sign and unit-free digits, such as ">50", "0.1-0.2", "200". */
export const numbers = (text) => bare(text).match(/\d+(?:\.\d+)?/g) || []

export function checkPathway(pathway, cpr, sections) {
  const problems = []
  const words = cprWords(cpr)
  const known = new Set(numbers(words))
  const ids = new Set()
  for (const node of pathway.nodes) {
    if (ids.has(node.id)) problems.push(`box ${node.id} appears twice`)
    ids.add(node.id)
    if (node.opens && !sections.has(node.opens)) problems.push(`box ${node.id} opens "${node.opens}", which is not a section`)
    const said = [...(node.heading || []), ...(node.lines || []), ...(node.body || [])].join(' ')
    for (const n of numbers(said)) if (!known.has(n)) problems.push(`box ${node.id}: the number ${n} is not in the CPR ("${said}")`)
    if (numbers(said).length && !node.source) problems.push(`box ${node.id} states numbers but names no source`)
    for (const [, quote] of String(node.source || '').matchAll(/"([^"]{8,})"/g)) {
      for (const part of quote.split(/\s*(?:\.\.\.|…)\s*/).filter(Boolean)) {
        if (!words.includes(bare(part))) problems.push(`box ${node.id}: the source quotes words that are not in the CPR: "${part}"`)
      }
    }
  }
  for (const edge of pathway.edges) {
    for (const end of [edge.from, edge.to]) if (end && !ids.has(end)) problems.push(`a line points at "${end}", which is not a box`)
  }
  return problems
}

const boxWords = (node) => bare([...(node.heading || []), ...(node.lines || []), ...(node.body || [])].join(' '))

/** The boxes a child's team reads on the way from one box, answering each question as the case does. */
export function walk(pathway, start, answers = {}) {
  const nodes = new Map(pathway.nodes.map((n) => [n.id, n]))
  const way = new Set()
  const unanswered = []
  const todo = [start]
  while (todo.length) {
    const id = todo.pop()
    if (way.has(id) || !nodes.has(id)) continue
    way.add(id)
    let out = pathway.edges.filter((e) => e.from === id && e.style !== 'leader')
    if (nodes.get(id).kind === 'decision') {
      out = out.filter((e) => e.label === answers[id])
      if (!out.length) unanswered.push(id)
    }
    todo.push(...out.map((e) => e.to))
  }
  // Notes hang on a box by a dashed line: they are read with it, and the way does not go on through them
  const read = new Set(way)
  for (const e of pathway.edges.filter((x) => x.style === 'leader')) {
    if (way.has(e.from)) read.add(e.to)
    if (way.has(e.to)) read.add(e.from)
  }
  return { read, unanswered }
}

/** Patient cases and warnings of one CPR (sources/<KEY>/cases.json) against its drawing. */
export function checkCases(pathway, cpr, cases) {
  const problems = []
  const words = cprWords(cpr)
  const boxes = new Map(pathway.nodes.map((n) => [n.id, n]))
  const flows = pathway.edges.filter((e) => e.style !== 'leader')
  // Every box lies on the way from the entry or from a block that stands apart on purpose, or hangs on such a box
  const apart = new Set(cases.apart || [])
  const reached = new Set()
  const todo = [cases.entry, ...apart]
  while (todo.length) {
    const id = todo.pop()
    if (reached.has(id)) continue
    reached.add(id)
    todo.push(...flows.filter((e) => e.from === id).map((e) => e.to))
  }
  for (const e of pathway.edges.filter((x) => x.style === 'leader')) {
    if (reached.has(e.from) || reached.has(e.to)) reached.add(e.from).add(e.to)
  }
  for (const id of apart) if (flows.some((e) => e.to === id)) problems.push(`"${id}" is named in "apart", but an arrow leads into it`)
  for (const n of pathway.nodes) {
    const footnote = /^[*†]/.test(n.lines?.[0] || '')
    if (n.kind !== 'text' && !footnote && !reached.has(n.id)) problems.push(`nothing leads into box ${n.id}: draw the arrow, or name its block in "apart"`)
  }
  const check = (who, item, read) => {
    if (!words.includes(bare(item.quote))) problems.push(`${who}: the quoted words are not in the CPR: "${item.quote}"`)
    if (item.not_drawn) return
    const box = boxes.get(item.box)
    if (!box) problems.push(`${who}: names no box of the drawing, and does not say why it is not drawn`)
    else if (!item.drawn || !boxWords(box).includes(bare(item.drawn))) problems.push(`${who}: box ${item.box} does not say "${item.drawn}"`)
    else if (read && !read.has(item.box)) problems.push(`${who}: the child never reaches box ${item.box}, which says "${item.drawn}"`)
  }
  if (!cases.cases?.length) problems.push('there are no patient cases')
  for (const c of cases.cases || []) {
    const start = c.start || cases.entry
    // A case may start elsewhere only at a block that stands apart
    if (start !== cases.entry && !apart.has(start)) problems.push(`case ${c.id}: "${start}" is not the start of a block that stands apart`)
    const { read, unanswered } = walk(pathway, start, c.answers)
    if (!read.size) problems.push(`case ${c.id}: starts at "${start}", which is not a box`)
    for (const q of unanswered) problems.push(`case ${c.id}: reaches the question "${q}" and does not answer it`)
    for (const item of c.must) check(`case ${c.id}`, item, read)
  }
  for (const item of cases.warnings || []) check(`warning ${item.id}`, item)
  return problems
}

export function checkAll(root = '.') {
  const problems = []
  const at = (p) => `${root}/${p}`
  const catalogue = read(at('content/carebook/catalogue.json'))
  const names = new Set(catalogue.columns.flat().flatMap((g) => g.lists).flatMap((l) => l.items).map((i) => i.name))
  const form = read(at('src/host/review-form.json'))
  const questions = new Set(form.items.map((i) => i.number))

  for (const key of readdirSync(at('content')).filter((k) => existsSync(at(`content/${k}/topic.json`)))) {
    const say = (m) => problems.push(`${key}: ${m}`)
    const topic = read(at(`content/${key}/topic.json`))
    const cpr = read(at(`sources/${key}/cpr.json`))
    const info = read(at(`content/${key}/cpr-info.json`))
    if (info.version !== cpr.meta.version) say('the documents were built from another CPR version: run pipeline/build.py')
    if (!names.has(topic.name)) say(`"${topic.name}" is not in the Care Book list (content/carebook/catalogue.json)`)
    if (topic.reviewed && !topic.reviewedBy) say('"reviewed": true needs "reviewedBy" with name, role and date (RULES.md, R3)')
    const sections = new Set(topic.tabs.flatMap((t) => t.sections.map((s) => s.code)))
    if (existsSync(at(`content/${key}/review.json`))) {
      for (const point of read(at(`content/${key}/review.json`)).points) {
        if (!questions.has(point.number)) say(`review note for question ${point.number}, which is not in the form`)
        for (const s of point.sections) if (!sections.has(s)) say(`review note names "${s}", which is not a section`)
      }
    }
    if (topic.stage === 'pathway') {
      const pathway = read(at(`content/${key}/pathway.json`))
      checkPathway(pathway, cpr, sections).forEach(say)
      if (existsSync(at(`sources/${key}/cases.json`))) checkCases(pathway, cpr, read(at(`sources/${key}/cases.json`))).forEach(say)
      else say('no patient cases: write sources/<KEY>/cases.json (docs/ADD-A-TOPIC.md)')
      if (readFileSync(at(`content/${key}/pathway.svg`), 'utf8') !== drawPathway(pathway, topic)) say('pathway.svg is not the drawing of pathway.json: run npm run pathway')
    }
  }
  for (const disease of read(at('content/carebook/by-cancer.json')).diseases) {
    for (const row of disease.topics) if (!names.has(row.topic)) problems.push(`by-cancer: "${row.topic}" is not in the Care Book list`)
  }
  for (const item of read(at('content/carebook/tools.json')).groups.flatMap((g) => g.items)) {
    if (!/^https:\/\//.test(item.url)) problems.push(`tools: ${item.name} needs an https address`)
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const problems = checkAll()
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('Content checks passed.')
  for (const key of readdirSync('content').filter((k) => existsSync(`sources/${k}/cases.json`))) {
    const cases = read(`sources/${key}/cases.json`)
    const open = [...cases.cases.flatMap((c) => c.must), ...(cases.warnings || [])].filter((i) => i.not_drawn && i.harm === 'high')
    if (open.length) console.log(`${key}: ${open.length} high-harm items are not on the drawing (sources/${key}/cases.json).`)
  }
}

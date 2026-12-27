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
}

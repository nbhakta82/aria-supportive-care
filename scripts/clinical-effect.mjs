// What a reader would now be told differently: every sentence, pathway box and arrow added or taken away by this work.
// The files as they are now are compared with the version the work started from (git merge-base of the base and HEAD),
// so that what others published on the base since then is not listed.
//   node scripts/clinical-effect.mjs --base origin/main
// No packages: GitHub runs it without installing any.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function baseOf(argv) {
  const at = argv.indexOf('--base')
  return (at > -1 && argv[at + 1]) || 'origin/main'
}

// Other line breaks are not other words
const words = (lines) => [lines || []].flat().join(' ').replace(/\s+/g, ' ').trim()

// The fields of a box and of an arrow: compared in words below, or only placing and sizing.
// A field added later is listed as it stands, so that it is not missed without a sign.
const BOX = new Set(['id', 'kind', 'heading', 'lines', 'body', 'opens', 'url', 'source', 'x', 'y', 'w', 'h', 'bodyH', 'align'])
const ARROW = new Set(['from', 'to', 'label', 'style', 'points', 'labelAt'])
const others = (item, known) => Object.keys(item).filter((k) => !known.has(k)).sort().map((k) => `, ${k}: ${JSON.stringify(item[k])}`).join('')
const STYLES = { flow: '', line: 'no arrowhead', leader: 'dotted line' }

function pathwayItems({ meta = {}, nodes = [], edges = [] }) {
  const out = []
  // The drawing's own label, read aloud by a screen reader
  if (meta.title) out.push(`pathway title (read aloud): ${words(meta.title)}`)
  if (meta.description) out.push(`pathway description (read aloud): ${words(meta.description)}`)
  for (const n of nodes) {
    const under = words(n.body)
    const said = [words(n.heading), words(n.lines), under && `under the box: ${under}`].filter(Boolean).join(' | ')
    out.push(`pathway box ${n.id} (${n.kind}): ${said} -> ${[n.opens, n.url].filter(Boolean).join(', ') || 'no link'}${others(n, BOX)}`)
    if (n.source) out.push(`source of pathway box ${n.id} (the page and quote behind it, not words of the box): ${words(n.source)}`)
  }

  const names = new Map(nodes.map((n) => [n.id, words(n.heading) || words(n.lines) || n.id]))
  const shared = [...names.values()].filter((name, i, all) => all.indexOf(name) !== i)
  const name = (id) => (shared.includes(names.get(id)) ? `${names.get(id)} [${id}]` : names.get(id) || id)
  const arrows = edges.map((e) => {
    const style = e.style || 'flow'
    const how = [words(e.label), STYLES[style] ?? style].filter(Boolean).join(', ')
    const more = others(e, ARROW)
    return {
      // By the boxes' ids, so that new words in a box do not make its arrows look new
      key: JSON.stringify(['arrow', e.from, e.to, words(e.label), style, more]),
      text: `arrow: ${name(e.from)} -> ${name(e.to)}${how ? ` (${how})` : ''}${more}`
    }
  })
  return [...out.map((text) => ({ key: text, text })), ...arrows]
}

function items(path, text) {
  if (!text) return []
  const data = JSON.parse(text)
  if (path.endsWith('pathway.json')) return pathwayItems(data)
  const out = []
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk)
    if (!x || typeof x !== 'object') return
    if (typeof x.description === 'string') out.push(x.description)
    if (x.tableDetails) for (const row of x.tableDetails) out.push(Object.keys(row).filter((k) => /^tableCol/.test(k)).map((k) => row[k]).join(' | '))
    Object.values(x).forEach(walk)
  }
  walk(data)
  return out.map((s) => ({ key: s, text: s }))
}

/** The report. before and after: { path: text of the file }; a file that is in one only was added or removed. */
export function compare(before, after) {
  const out = []
  let changes = 0
  for (const path of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
    const was = items(path, before[path])
    const is = items(path, after[path])
    const had = new Set(was.map((i) => i.key))
    const has = new Set(is.map((i) => i.key))
    const gone = was.filter((i) => !has.has(i.key))
    const added = is.filter((i) => !had.has(i.key))
    // A file that comes or goes is named even when it holds nothing that is read above
    const whole = [!(path in after) && '- removed: the whole file', !(path in before) && '- added: a new file'].filter(Boolean)
    const lines = [...whole, ...gone.map((i) => `- removed: ${i.text}`), ...added.map((i) => `- added: ${i.text}`)]
    if (!lines.length) continue
    changes += lines.length
    out.push(`\n### ${path}`, ...lines)
  }
  out.push(changes ? `\n${changes} sentences differ.` : 'No sentence that a reader sees has changed.')
  return out.join('\n')
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: 'pipe' })
const COMPARED = /^content\/[^/]+\/(documents\/[^/]+\.json|pathway\.json)$/

function since(base) {
  git('rev-parse', '--verify', '--quiet', `${base}^{commit}`)
  let start = base
  let note = ''
  try {
    start = git('merge-base', base, 'HEAD').trim()
  } catch {
    note = `Compared with the tip of ${base}, because no common version was found.\n`
  }
  const then = git('ls-tree', '-r', '-z', '--name-only', start, 'content').split('\0').filter((p) => COMPARED.test(p))
  const now = readdirSync('content').flatMap((key) => {
    const documents = `content/${key}/documents`
    const list = existsSync(documents) ? readdirSync(documents).map((f) => `${documents}/${f}`) : []
    return [...list, `content/${key}/pathway.json`].filter((p) => COMPARED.test(p) && existsSync(p))
  })
  return note + compare(
    Object.fromEntries(then.map((p) => [p, git('show', `${start}:${p}`)])),
    Object.fromEntries(now.map((p) => [p, readFileSync(p, 'utf8')]))
  )
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = baseOf(process.argv)
  try {
    console.log(since(base))
  } catch (error) {
    console.log(`The comparison with "${base}" could not be made, so nothing is known about what changed (${error.message.split('\n')[0]}).`)
    // Fails the GitHub job, so that no list does not pass for no change; the line above is still in its summary
    process.exitCode = 1
  }
}

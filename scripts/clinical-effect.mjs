// What a reader would now be told differently: every sentence and pathway box added or taken away since a base.
//   node scripts/clinical-effect.mjs --base origin/main
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const base = process.argv[process.argv.indexOf('--base') + 1] || 'origin/main'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 })
const atBase = (path) => {
  try { return git('show', `${base}:${path}`) } catch { return null }
}

function sentences(path, text) {
  if (!text) return []
  const data = JSON.parse(text)
  if (path.endsWith('pathway.json')) return data.nodes.map((n) => `pathway box ${n.id}: ${[...(n.heading || []), ...(n.lines || [])].join(' ')} -> ${n.opens || 'no link'}`)
  const out = []
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk)
    if (!x || typeof x !== 'object') return
    if (typeof x.description === 'string') out.push(x.description)
    if (x.tableDetails) for (const row of x.tableDetails) out.push(Object.keys(row).filter((k) => /^tableCol/.test(k)).map((k) => row[k]).join(' | '))
    Object.values(x).forEach(walk)
  }
  walk(data)
  return out
}

const files = readdirSync('content').flatMap((key) => {
  const documents = `content/${key}/documents`
  const list = existsSync(documents) ? readdirSync(documents).filter((f) => f.endsWith('.json')).map((f) => `${documents}/${f}`) : []
  if (existsSync(`content/${key}/pathway.json`)) list.push(`content/${key}/pathway.json`)
  return list
})
let changes = 0
for (const path of files) {
  const before = sentences(path, atBase(path))
  const after = sentences(path, readFileSync(path, 'utf8'))
  const gone = before.filter((s) => !after.includes(s))
  const added = after.filter((s) => !before.includes(s))
  if (!gone.length && !added.length) continue
  changes += gone.length + added.length
  console.log(`\n### ${path}`)
  for (const s of gone) console.log(`- removed: ${s}`)
  for (const s of added) console.log(`- added: ${s}`)
}
console.log(changes ? `\n${changes} sentences differ.` : 'No sentence that a reader sees has changed.')

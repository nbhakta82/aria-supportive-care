import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from 'vitest'

/* Documents name files, headings and commands: this finds the ones that are gone, so no link leads nowhere. */
const read = (f) => readFileSync(f, 'utf8')
const DOCS = ['README.md', 'RULES.md', 'SECURITY.md', 'CHANGELOG.md', 'AGENTS.md', '.agents/skills/add-topic/SKILL.md',
  ...readdirSync('docs', { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join('docs', f))]
const scripts = JSON.parse(read('package.json')).scripts
const anchors = (text) => [...text.matchAll(/^#+ (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-'))

test('links, headings, files and commands in the documents exist', () => {
  const wrong = []
  for (const doc of DOCS) {
    const text = read(doc)
    for (const [, target] of text.matchAll(/\]\((?!https?:|mailto:)([^)\s]+)\)/g)) {
      const [file, anchor] = target.split('#')
      const path = file ? join(dirname(doc), file) : doc
      if (!existsSync(path)) wrong.push(`${doc}: ${target}`)
      else if (anchor && !anchors(read(path)).includes(anchor)) wrong.push(`${doc}: no heading ${target}`)
    }
    for (const [, script] of text.matchAll(/npm run ([\w:-]+)/g)) if (!scripts[script]) wrong.push(`${doc}: npm run ${script}`)
    for (const [, path] of text.matchAll(/`((?:src|tests|tests_tools|e2e|scripts|tools|docs|pipeline|\.github)\/[\w./-]+\.\w+)`/g)) {
      if (!existsSync(path)) wrong.push(`${doc}: ${path}`)
    }
  }
  expect(wrong).toEqual([])
})

import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

/* What can be read from the code of RULES.md (R4, the look) and of SECURITY.md (the module stores nothing and makes no
   requests of its own). Each check is also given a made-up fault, to show that it can fail. */
const look = JSON.parse(readFileSync('.github/aria-look.json', 'utf8'))
const files = (dir, kinds) => readdirSync(dir, { recursive: true }).filter((f) => kinds.test(f)).map((f) => [`${dir}/${f}`, readFileSync(`${dir}/${f}`, 'utf8')])
const moduleStyles = files('src/supportive', /\.(vue|css)$/)
const allStyles = [...moduleStyles, ...files('src/host', /\.(vue|css)$/)]
const moduleCode = files('src/supportive', /\.(vue|js)$/)

const found = (list, pattern) => list.flatMap(([f, text]) => [...text.matchAll(pattern)].map((m) => `${m[0]} in ${f}`))
const bare = (list) => list.map(([f, text]) => [f, text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')])

const long = (c) => (c.length <= 5 ? `#${[...c.slice(1)].map((x) => x + x).join('')}` : c).toLowerCase()
const allowed = new Set([...look.colors.aria, ...look.colors.shades].map(long))
const otherColors = (list) => found(list.map(([f, text]) => [f, text.replace(/href="[^"]*"|url\([^)]*\)/g, '')]), /#[0-9a-fA-F]{3,8}\b/g)
  .filter((x) => !allowed.has(long(x.split(' in ')[0])))
const colorFunctions = (list) => found(list, /\b(?:rgba?|hsla?|oklch|color-mix)\(/g)
const otherFonts = (list) => found(list, /font-family:(?!\s*inherit)[^;}]+/g)
const requests = (list) => found(bare(list), /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\baxios\b/g)
const storage = (list) => found(bare(list), /\blocalStorage\b|\bsessionStorage\b|indexedDB|document\.cookie|\bcaches\./g)
const hostImports = (list) => found(bare(list), /(?:\bfrom|\bimport)\s*\(?\s*['"][^'"]*\/host\/[^'"]*['"]/g)
const rawMarkup = (list) => found(bare(list), /innerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/g)
const usingVHtml = (list) => bare(list).filter(([, text]) => text.includes('v-html')).map(([f]) => f).sort()

describe('fixed rules', () => {
  test('R4: only the colors of the ARIA Guide', () => {
    expect(otherColors(allStyles)).toEqual([])
    expect(otherColors([['made-up.css', '.a { color: #123456; background: #FFF }']])).toEqual(['#123456 in made-up.css'])
  })

  test('R4: the module writes no color as a function', () => {
    expect(colorFunctions(moduleStyles)).toEqual([])
    expect(colorFunctions([['made-up.css', '.a { color: rgba(1, 2, 3, .5) }']])).toEqual(['rgba( in made-up.css'])
  })

  test('R4: the module takes its font from ARIA', () => {
    expect(otherFonts(files('src/supportive', /\.(vue|css|js)$/))).toEqual([])
    expect(otherFonts([['made-up.css', '.a { font-family: inherit } .b { font-family: Arial }']])).toEqual(['font-family: Arial  in made-up.css'])
  })
})

describe('the module', () => {
  test('sends nothing', () => {
    expect(requests(moduleCode)).toEqual([])
    expect(requests([['made-up.js', "fetch('/x')"]])).toEqual(['fetch( in made-up.js'])
  })

  test('stores nothing', () => {
    expect(storage(moduleCode)).toEqual([])
    expect(storage([['made-up.js', 'localStorage.x = 1']])).toEqual(['localStorage in made-up.js'])
  })

  test('imports nothing from the stand-in site', () => {
    expect(hostImports(moduleCode)).toEqual([])
    expect(hostImports([['made-up.js', "import x from '../host/y.js'"]])).toEqual(["from '../host/y.js' in made-up.js"])
  })

  test('inserts markup only where its text is known to be made safe', () => {
    expect(rawMarkup(moduleCode)).toEqual([])
    expect(rawMarkup([['made-up.js', 'box.innerHTML = words']])).toEqual(['innerHTML in made-up.js'])
    // v-html is used on purpose: for text passed through toHtml (engine/text.js), and for the drawing that the
    // project's own program writes (scripts/pathway.mjs). A new use needs a look at how its text is made safe.
    const known = ['src/supportive/components/ListItems.vue', 'src/supportive/components/PathwayFigure.vue', 'src/supportive/components/TextRows.vue']
    expect(usingVHtml(moduleCode)).toEqual(known)
    expect(usingVHtml([...moduleCode, ['src/supportive/components/MadeUp.vue', '<p v-html="words"></p>']])).not.toEqual(known)
  })
})

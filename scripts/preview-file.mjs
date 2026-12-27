// The whole test site as one file that opens by double-click: preview/ARIA-supportive-care.html.
// The repository is private, so there is no website; this file is attached to each release as the "Try it" link.
// It needs nothing beside it: the CPR PDF is opened from the copy on GitHub.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'vite'

const work = '.cache/preview'
const out = 'preview'

process.env.VITE_FILES = 'https://github.com/nbhakta82/aria-supportive-care/blob/main/public/'
await build({
  logLevel: 'warn',
  base: './',
  build: {
    outDir: work,
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: 100_000,
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
})

const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const assets = readdirSync(`${work}/assets`)
const only = (ending) => {
  const found = assets.filter((f) => f.endsWith(ending))
  if (found.length !== 1) throw new Error(`Expected one ${ending} file, found ${found.length}`)
  return readFileSync(`${work}/assets/${found[0]}`, 'utf8')
}

const css = only('.css').replace(/url\((['"]?)[^)'"]*?(OpenSans-aria-\d+\.woff2)\1\)/g, (_, q, file) => `url(${data(`public/fonts/${file}`, 'font/woff2')})`)
const js = only('.js').replace(/<\/(script)/gi, '<\\/$1')
let html = readFileSync(`${work}/index.html`, 'utf8')
  .replace(/<script[^>]*type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<link rel="icon"[^>]*>/, () => `<link rel="icon" type="image/png" href="${data('public/favicon.ico', 'image/png')}">`)
html = html.replace('</body>', () => `<script type="module">${js}</script>\n</body>`)

const left = html.match(/(?:src|href)="\.?\/assets\/[^"]+"/)
if (left) throw new Error(`The file still needs ${left[0]}`)

// St. Jude Sans is licensed: it is never in this repository or a release. With ARIA_FONTS=<folder holding
// ARIA's font files> a second copy is written for viewing on this computer only, in ARIA's own lettering.
let name = 'ARIA-supportive-care.html'
if (process.env.ARIA_FONTS) {
  const faces = [['regular', 400], ['regular-italic', 400, 'italic'], ['book', 600], ['medium', 700], ['bold', 800]]
    .map(([file, weight, style = 'normal']) => `@font-face{font-family:'St. Jude Sans';font-weight:${weight};font-style:${style};src:url(${data(`${process.env.ARIA_FONTS}/sjs-${file}.woff2`, 'font/woff2')}) format('woff2')}`)
  html = html.replace('</head>', () => `<style>${faces.join('')}</style>\n</head>`)
  name = 'ARIA-supportive-care-with-StJude-font.html'
}

mkdirSync(out, { recursive: true })
writeFileSync(`${out}/${name}`, html)
rmSync(work, { recursive: true, force: true })
console.log(`${out}/${name} written (${Math.round(html.length / 1024)} kB)`)

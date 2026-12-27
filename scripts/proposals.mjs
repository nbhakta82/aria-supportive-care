// Clickable mock-ups of redesign options (docs/UI-PROPOSALS.md), made from the MTX pathway's own data, so that they
// hold no clinical words or routes of their own.   node scripts/proposals.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const pathway = JSON.parse(read('content/METH_SUPP/pathway.json'))
const svg = read('content/METH_SUPP/pathway.svg').replace(/^<\?xml[^>]+>\s*/, '')
const node = (start) => {
  const found = pathway.nodes.find((n) => n.id === start || n.id.split('_').slice(2).join('_') === start)
  if (!found) throw new Error(`No box "${start}"`)
  return found
}
const id = (name) => node(name).id

const page = (title, lead, body, script) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>
body { margin: 0; font-family: 'Open Sans', Arial, sans-serif; background: #f5f5f5; color: #000; }
header { padding: 1rem; background: #491367; color: #ffffff; } h1 { margin: 0; font-size: 1.4rem; }
main { max-width: 1270px; margin: 0 auto; padding: 1rem; }
.note { padding: .75rem 1rem; border: 2px solid #fac013; border-radius: .25rem; background: #fff6da; }
fieldset { margin: 0 0 1rem; padding: .5rem 1rem; border: 0; border-radius: .5rem; background: #ffffff; }
label, button { display: inline-block; min-height: 2.5rem; margin: .25rem .75rem .25rem 0; font-size: 1rem; }
button { padding: .4rem 1.25rem; border: 1px solid #712d91; border-radius: 15px; background: #ffffff; color: #712d91; font-weight: 600; cursor: pointer; }
svg { display: block; width: 100%; height: auto; background: #ffffff; } .dim { opacity: .18; }
.card { padding: 1rem; border-radius: .5rem; background: #ffffff; box-shadow: 0 .2rem .4rem #00000026; }
.card p { margin: .25rem 0; line-height: 1.5; }
</style></head><body><header><h1>${title}</h1></header><main>
<p class="note"><strong>Mock-up of a redesign option. Not approved and not for clinical use.</strong> ${lead}</p>
${body}
</main><script>${script}</script></body></html>
`

mkdirSync('docs/proposals', { recursive: true })

// 1. Say what the hospital has; the branches that cannot be used fade (nothing is removed)
const branches = {
  levels: { yes: ['MTX and SCr', 'Delayed MTX Clearance', 'Glucarpidase available'], no: ['SCr only', 'Acute Kidney Injury', 'Folinic acid rescue and increased fluids'] },
  glucarpidase: { yes: ['Glucarpidase', 'Glucarpidase use and timing'], no: [] },
  dialysis: { yes: ['Hemodialysis or peritoneal dialysis'], no: ['If dialysis is not available'] }
}
const asks = { levels: 'Can plasma methotrexate be measured here?', glucarpidase: 'Is glucarpidase available here?', dialysis: 'Is dialysis available here?' }
const ids = Object.fromEntries(Object.entries(branches).map(([k, v]) => [k, { yes: v.yes.map(id), no: v.no.map(id) }]))
writeFileSync('docs/proposals/1-your-resources.html', page('1. Your resources first',
  'The figure is the current one. Choosing what the hospital has fades the branches that do not apply.',
  Object.entries(asks).map(([k, q]) => `<fieldset><legend><strong>${q}</strong></legend>${['any', 'yes', 'no'].map((v) => `<label><input type="radio" name="${k}" value="${v}"${v === 'any' ? ' checked' : ''}> ${{ any: 'Show both', yes: 'Yes', no: 'No' }[v]}</label>`).join('')}</fieldset>`).join('') + svg,
  `const B = ${JSON.stringify(ids)}
document.addEventListener('change', () => {
  document.querySelectorAll('.dim').forEach((e) => e.classList.remove('dim'))
  for (const [key, sides] of Object.entries(B)) {
    const have = document.querySelector('input[name="' + key + '"]:checked').value
    if (have === 'any') continue
    for (const box of sides[have === 'yes' ? 'no' : 'yes']) document.getElementById(box)?.classList.add('dim')
  }
})`))

// 2. On a phone: the CPR's Figure 1 one question at a time, following the pathway's own arrows
const steps = Object.fromEntries(pathway.nodes.map((n) => [n.id, {
  lines: n.lines,
  next: pathway.edges.filter((e) => e.from === n.id && (e.style || 'flow') === 'flow').map((e) => ({ to: e.to, label: e.label || 'Next' }))
}]))
const notes = pathway.nodes.filter((n) => ['SCr threshold footnote', 'A no does not rule out AKI', 'How long to continue increased fluids'].some((x) => n.id.endsWith(x))).map((n) => n.lines.filter(Boolean).join(' '))
writeFileSync('docs/proposals/2-phone-steps.html', page('2. One question at a time, for a phone',
  'The same questions and boxes as the figure, shown one at a time.',
  `<div class="card" id="step" aria-live="polite"></div><p><button type="button" id="back">Back</button><button type="button" id="again">Start again</button></p>
<div class="card">${notes.map((n) => `<p>${n}</p>`).join('')}</div>`,
  `const S = ${JSON.stringify(steps)}
const start = ${JSON.stringify(id('Plasma MTX measured'))}
let trail = [start]
function show() {
  const step = S[trail.at(-1)]
  const card = document.getElementById('step')
  card.replaceChildren(...step.lines.filter(Boolean).map((line) => Object.assign(document.createElement('p'), { textContent: line })))
  for (const choice of step.next) card.append(Object.assign(document.createElement('button'), { type: 'button', textContent: choice.label, onclick: () => { trail.push(choice.to); show() } }))
}
document.getElementById('back').onclick = () => { if (trail.length > 1) trail.pop(); show() }
document.getElementById('again').onclick = () => { trail = [start]; show() }
show()`))
console.log('docs/proposals written')

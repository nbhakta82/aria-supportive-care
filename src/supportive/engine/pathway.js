// The pathway as a list, for a screen too narrow to read the drawing: every box, in the order the lines lead,
// each saying under which answers it applies.
const YES_NO = new Set(['Yes', 'No'])

/** Paragraphs from the lines a drawing broke to fit its box. */
export function paragraphs(lines = []) {
  const out = []
  let current = []
  for (const line of lines) {
    if (line) current.push(line)
    else if (current.length) {
      out.push(current.join(' '))
      current = []
    }
  }
  if (current.length) out.push(current.join(' '))
  return out
}

export function asList({ nodes, edges }) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const into = new Map(nodes.map((n) => [n.id, []]))
  const out = new Map(nodes.map((n) => [n.id, []]))
  const arrives = new Set(edges.map((e) => e.to))
  // A side box that nothing leads to (a note, a step beside another) follows the box it points at
  const ways = edges.map((e) => {
    const from = byId.get(e.from)
    const only = () => edges.filter((o) => o.from === e.from).length === 1 && edges.some((o) => o.to === e.to && o.from !== e.from)
    const side = !arrives.has(e.from) && from.kind !== 'title' && e.style && (e.style === 'leader' || only())
    return side ? { ...e, from: e.to, to: e.from } : e
  })
  for (const e of ways) {
    into.get(e.to).push(e)
    out.get(e.from).push(e)
  }
  // Boxes that start together stand together; then what follows each, a question's answers first
  const waiting = new Map(nodes.map((n) => [n.id, into.get(n.id).length]))
  const place = (a, b) => a.y - b.y || a.x - b.x
  const order = []
  function walk(group) {
    for (const n of group) {
      order.push(n.id)
      for (const e of out.get(n.id)) waiting.set(e.to, waiting.get(e.to) - 1)
    }
    for (const n of [...group].sort((a, b) => (b.kind === 'decision') - (a.kind === 'decision') || place(a, b))) {
      const next = out.get(n.id).map((e) => byId.get(e.to)).filter((m) => !waiting.get(m.id) && !order.includes(m.id))
      if (next.length) walk(next.sort(place))
    }
  }
  for (const start of nodes.filter((n) => !into.get(n.id).length).sort(place)) walk([start])

  // A box applies under an answer only if every arrow to it goes through that answer; a dotted leader only attaches
  const conditions = new Map()
  const arrowsTo = (id) => into.get(id).filter((e) => e.style !== 'leader')
  for (const id of order) {
    const arrows = arrowsTo(id)
    const paths = (arrows.length ? arrows : into.get(id)).map((e) => {
      const from = new Map(conditions.get(e.from))
      if (YES_NO.has(e.label)) from.set(e.from, e.label)
      return from
    })
    const [first = new Map(), ...rest] = paths
    conditions.set(id, new Map([...first].filter(([q, answer]) => rest.every((w) => w.get(q) === answer))))
  }

  const named = (n) => paragraphs(n.kind === 'adaptation' ? n.heading : n.lines).join(' ')
  // Where ways meet, say each of them: the answers alone would leave the box looking unconditional
  const meeting = (id) => {
    const arrows = arrowsTo(id)
    if (arrows.length < 2 || !arrows.some((e) => YES_NO.has(e.label))) return []
    return arrows.map((e) => ({ answer: YES_NO.has(e.label) ? `${e.label} to` : 'after', question: named(byId.get(e.from)) }))
  }
  return order.map((id) => {
    const n = byId.get(id)
    return {
      id,
      kind: n.kind,
      opens: n.opens,
      url: n.url,
      source: n.source,
      title: n.kind === 'note' || n.kind === 'text' ? '' : named(n),
      text: n.kind === 'section' ? paragraphs(n.body) : ['note', 'text', 'adaptation'].includes(n.kind) ? paragraphs(n.lines) : [],
      // Only the nearest questions: the earlier ones are implied
      under: [...conditions.get(id)].slice(-2).map(([q, answer]) => ({ answer: `${answer} to`, question: named(byId.get(q)) })),
      either: meeting(id),
      answers: n.kind === 'decision' ? out.get(id).filter((e) => YES_NO.has(e.label)).map((e) => ({ answer: e.label, to: e.to, name: named(byId.get(e.to)) || paragraphs(byId.get(e.to).lines).join(' ') })).sort((a) => (a.answer === 'Yes' ? -1 : 1)) : []
    }
  })
}

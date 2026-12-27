<script setup>
// One section's rows, drawn as ARIA draws them: paragraphs, bullets by level, tables, footnotes.
import { computed, provide } from 'vue'
import { toHtml as marks } from '../engine/text.js'
import AdaptedMark from './AdaptedMark.vue'
import ListItems from './ListItems.vue'

const props = defineProps({
  rows: { type: Array, required: true },
  // Words of the CPR that name another part of the topic: they become a link to it
  links: { type: Array, default: () => [] },
  picture: { type: Function, default: () => null }
})
const emit = defineEmits(['section'])

const toHtml = (text) => props.links.reduce((html, link) => html.replace(link.words, `<a href="${link.href}" data-section="${link.section}">${link.words}</a>`), marks(text))
provide('scHtml', toHtml)
function follow(event) {
  const link = event.target.closest?.('a[data-section]')
  if (!link) return
  event.preventDefault()
  emit('section', link.dataset.section)
}

// Bullets in a row become one list, with the deeper levels inside
const blocks = computed(() => {
  const out = []
  for (const row of props.rows) {
    const list = row.displayType === 'BULLET' || row.displayType === 'ORDEREDLIST'
    if (!list) {
      out.push({ type: row.displayType, row })
      continue
    }
    const node = { row, children: [] }
    const level = Number(row.bulletHierarchy || 1)
    let holder = out[out.length - 1]
    if (!holder || holder.type !== 'LIST' || (level === 1 && holder.ordered !== (row.displayType === 'ORDEREDLIST'))) {
      holder = { type: 'LIST', ordered: row.displayType === 'ORDEREDLIST', items: [] }
      out.push(holder)
    }
    let items = holder.items
    for (let depth = 1; depth < level && items.length; depth++) items = items[items.length - 1].children
    items.push(node)
  }
  return out
})

const columns = (details) => [...new Set(details.flatMap((d) => Object.keys(d)).filter((k) => /^tableCol\d+$/.test(k)))].sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)))

// A cell merged downwards in the CPR is shown once, spanning its rows
function body(details) {
  const names = columns(details)
  const records = details.filter((d) => d.displayCode === 'RECORD')
  return records.map((record, i) => names.map((name) => {
    if (record.rowMerge?.includes(name)) return null
    let span = 1
    while (records[i + span]?.rowMerge?.includes(name)) span++
    return { name, text: record[name], span, adapted: record.adapted && name === names[0] }
  }).filter(Boolean))
}
// A section without h3 starts its subheadings there, so that no heading level is skipped
const deeper = (level) => level > 3 && props.rows.some((r) => r.heading && r.heading < 4)
const headings = (details) => (columns([details[0]]).length ? columns(details).map((name) => details[0][name]) : [])
</script>

<template>
  <div class="ag-sc-rows" @click="follow">
    <template v-for="(block, n) in blocks" :key="n">
      <component :is="block.ordered ? 'ol' : 'ul'" v-if="block.type === 'LIST'">
        <ListItems :items="block.items" />
      </component>

      <div v-else-if="block.type === 'TABLE'" class="table-responsive ag-sc-table" tabindex="0" role="region" :aria-label="block.row.tableDetails[0].tableTitle">
        <table class="table table-bordered">
          <caption v-if="block.row.tableDetails[0].tableTitle" v-html="toHtml(block.row.tableDetails[0].tableTitle)"></caption>
          <thead v-if="headings(block.row.tableDetails).length">
            <tr><th v-for="(heading, i) in headings(block.row.tableDetails)" :key="i" scope="col" v-html="toHtml(heading)"></th></tr>
          </thead>
          <tbody>
            <tr v-for="(cells, i) in body(block.row.tableDetails)" :key="i">
              <component :is="cell.name === 'tableCol1' ? 'th' : 'td'" v-for="cell in cells" :key="cell.name" :rowspan="cell.span > 1 ? cell.span : undefined" :scope="cell.name === 'tableCol1' ? (cell.span > 1 ? 'rowgroup' : 'row') : undefined">
                <AdaptedMark v-if="cell.adapted" /><span v-html="toHtml(cell.text)"></span>
              </component>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-else-if="block.type === 'FOOTNOTE'" class="ag-sc-footnote" v-html="toHtml(block.row.description)"></p>

      <template v-else>
        <component :is="block.row.heading ? (deeper(block.row.heading) ? 'h4' : 'h3') : 'p'" :class="{ 'ag-sc-small': deeper(block.row.heading) }">
          <AdaptedMark v-if="block.row.adapted" /><span v-html="toHtml(block.row.heading ? block.row.description.replace(/\*\*/g, '') : block.row.description)"></span>
        </component>
        <figure v-if="block.row.figure && picture(block.row.figure.file)" class="ag-sc-figure">
          <img :src="picture(block.row.figure.file)" :alt="`${block.row.figure.title}: the flowchart as printed on page ${block.row.figure.page} of the CPR. The same steps are in the pathway.`">
          <figcaption>As printed in the CPR, page {{ block.row.figure.page }}.</figcaption>
        </figure>
      </template>
    </template>
  </div>
</template>

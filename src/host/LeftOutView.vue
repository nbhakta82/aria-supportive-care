<script setup>
/*
 * What the pathway drawings leave out, to read: nothing is answered here.
 * Every clinical word comes from left-out.json, which pipeline/gaps.py --publish writes from sources/<KEY>/cases.json.
 * A page of the test site only: the module for ARIA does not use it.
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './review.css'
import list from './left-out.json'

const props = defineProps({
  repo: { type: Object, required: true },
  cpr: { type: Function, required: true } // the address of a topic's CPR PDF
})

const KINDS = [['never', 'Never give'], ['stop', 'Stop or hold'], ['escalate', 'When to escalate'], ['time', 'Time limits'], ['dose', 'Dose limits'], ['other', 'Other']]
const total = list.topics.reduce((n, t) => n + t.lines.length, 0)
const github = `https://github.com/${props.repo.owner}/${props.repo.name}`

const route = useRoute()
const chosen = computed(() => list.topics.find((t) => t.slug === route.query.topic))
const shown = computed(() => (chosen.value ? [chosen.value] : list.topics))
const groups = (topic) => KINDS.map(([kind, title]) => ({ kind, title: title.toLowerCase(), lines: topic.lines.filter((l) => l.kind === kind) })).filter((g) => g.lines.length)
const saysThisChild = (line) => /this child/i.test(`${line.say} ${line.quote} ${line.not_drawn}`)
</script>

<template>
  <div class="ag-dis container left-out">
    <h1>What the drawings leave out<template v-if="chosen">: {{ chosen.name }}</template></h1>
    <!-- A link from a topic's strip arrives here: the first screen must say that one topic is shown -->
    <p v-if="chosen">Showing {{ chosen.name }} only, {{ chosen.lines.length }} lines. <RouterLink class="no-print" :to="{ name: 'host-left-out' }">Show all topics</RouterLink></p>
    <p class="s-note warn"><strong>{{ list.purpose }}</strong></p>
    <p><strong>This is a list for the team to be aware of, not a form: nothing can be answered here.</strong> Marking is done in a Word table (a Word file of the same lines): see the foot of this page.</p>
    <p class="s-small s-muted">List version: {{ list.version }}</p>

    <section class="s-card" aria-labelledby="what">
      <h2 id="what">What this is</h2>
      <p v-for="p in list.about.split('\n\n')" :key="p">{{ p }}</p>
      <p class="mb-0">The lines are grouped by kind of warning and keep their numbers from the Word table, so the numbers do not run in order. Where a line speaks of “this child”, it means a made-up patient case, described under that line.</p>
    </section>

    <nav class="s-tabs no-print" aria-label="Topics in this list">
      <RouterLink class="s-tab" :to="{ name: 'host-left-out' }" active-class="" exact-active-class="" :aria-current="chosen ? undefined : 'true'">All topics ({{ total }} lines)</RouterLink>
      <RouterLink v-for="t in list.topics" :key="t.key" class="s-tab" :to="{ name: 'host-left-out', query: { topic: t.slug } }" active-class="" exact-active-class="" :aria-current="chosen === t ? 'true' : undefined">{{ t.name }} ({{ t.lines.length }} lines)</RouterLink>
    </nav>

    <section v-for="t in shown" :key="t.key" class="topic" :data-topic="t.slug" :aria-labelledby="`left-out-${t.slug}`">
      <h2 :id="`left-out-${t.slug}`" class="s-band">{{ t.name }}: {{ t.lines.length }} lines</h2>
      <ul class="topic__links">
        <li>{{ t.cpr }}</li>
        <li><RouterLink :to="`/care-book/supportive-care/topics/${t.slug}`">Open the pathway<span class="visually-hidden"> of {{ t.name }} on this site</span></RouterLink></li>
        <li><a :href="cpr(t)" target="_blank" rel="noopener">Open the CPR (PDF)<span class="visually-hidden"> of {{ t.name }} (opens in a new window)</span></a></li>
      </ul>

      <template v-for="g in groups(t)" :key="g.kind">
        <h3 :id="`left-out-${t.slug}-${g.kind}`">{{ t.name }}, left out of the drawing: {{ g.title }} ({{ g.lines.length }})</h3>
        <table class="s-table" :aria-labelledby="`left-out-${t.slug}-${g.kind}`">
          <thead>
            <tr><th scope="col">No.</th><th scope="col">What the drawing leaves out</th><th scope="col">Page of the CPR</th><th scope="col">The guideline’s words</th><th scope="col">AI helper’s note on the drawing</th></tr>
          </thead>
          <tbody>
            <tr v-for="l in g.lines" :key="l.number">
              <!-- On a phone each line stands alone and names its CPR and kind; a screen reader has them from the heading -->
              <th scope="row"><span class="where" aria-hidden="true">{{ t.name }} · {{ g.title }} · line </span><span class="number">{{ l.number }}</span></th>
              <td data-label="What the drawing leaves out">{{ l.say }}</td>
              <td class="page" data-label="Page of the CPR"><a :href="`${cpr(t)}#page=${l.page}`" target="_blank" rel="noopener">Page {{ l.page }}<span class="visually-hidden"> of the {{ t.name }} CPR (opens in a new window)</span></a></td>
              <td data-label="The guideline’s words"><blockquote>{{ l.quote }}</blockquote></td>
              <td data-label="AI helper’s note on the drawing">
                <template v-if="l.not_drawn !== 'missing'">{{ l.not_drawn }}</template>
                <span v-if="l.case && saysThisChild(l)" class="case s-small s-muted">Made-up case {{ l.case.id }}: {{ l.case.child }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </template>
    </section>

    <p>To mark the lines for the director, <a :href="`${github}/raw/main/docs/Missing-from-the-drawings.docx`">download the Word table of all the lines</a> and read <a :href="`${github}/blob/main/docs/MISSING-FROM-THE-DRAWINGS.md`">how to mark them (page on GitHub)</a>.</p>
  </div>
</template>

<style scoped>
.s-tab { white-space: normal; }
/* Side by side the long names break into narrow columns on a phone */
@media (max-width: 575.98px) { .s-tab { flex-basis: 100%; } }
.topic { margin-bottom: 2rem; }
.topic__links { display: flex; flex-wrap: wrap; gap: .25rem 1.5rem; margin: 0 0 1.5rem; padding: 0; list-style: none; }
h3 { break-after: avoid; }
.s-table { table-layout: fixed; margin-bottom: 1.5rem; overflow-wrap: break-word; }
.s-table thead th:nth-child(1) { width: 3.5rem; }
.s-table thead th:nth-child(2) { width: 24%; }
.s-table thead th:nth-child(3) { width: 6.5rem; }
.s-table thead th:nth-child(5) { width: 22%; }
/* Some of the guideline's words are a list of times on several lines */
blockquote { margin: 0; padding-left: .75rem; border-left: 3px solid #e3d5e9; font-size: inherit; white-space: pre-line; }
.where { display: none; }
.case { display: block; margin-top: .5rem; }
/* The column names stay in view, so that no row in a long group reads as an instruction */
@media screen and (min-width: 768px) {
  .s-table thead th { position: sticky; top: 0; background: #e2eedb; box-shadow: 0 2px 0 #71ab454d; }
}
/* On a phone each line is a block with its column names, as on the maps of the disease pages */
@media screen and (max-width: 767.98px) {
  .s-table, .s-table tbody, .s-table tr, .s-table th, .s-table td { display: block; }
  .s-table { background: transparent; }
  .s-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .s-table tbody tr { margin-bottom: 1rem; padding: .5rem .75rem; border: 1px solid #ced4da; border-radius: .25rem; background: #ffffff; }
  .s-table tbody th, .s-table tbody td { padding: .25rem 0; border: 0; }
  .s-table td:empty { display: none; }
  .where { display: inline; }
  .s-table td::before { content: attr(data-label); display: block; font-weight: 600; }
  .s-table td.page::before { content: none; } /* "Page 10" says it */
}
</style>

<script setup>
// What each ARIA disease guideline (AMG) says about supportive care, and where it belongs.
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { TOPICS, byCancer, catalogue } from '../content.js'
import { useSupportive } from '../context.js'
import BreadCrumbs from '../components/BreadCrumbs.vue'

const context = useSupportive()
const route = useRoute()
const RELATIONS = [
  { id: 'specific', title: 'Advice particular to this cancer', note: 'Stays in the disease guideline.' },
  { id: 'general-repeated', title: 'General advice repeated in the disease guideline', note: 'Candidate to move into the supportive care topic, with a link from the disease guideline.' },
  { id: 'pointer', title: 'Points to the supportive care guidance', note: 'Only needs a working link.' },
  { id: 'mention', title: 'Mentioned in passing', note: 'No action needed unless the panel wants a link.' }
]
const here = new Map(TOPICS.map((t) => [t.name.toLowerCase(), t]))
const names = catalogue.columns.flat().flatMap((g) => g.lists).flatMap((l) => l.items)
const onAria = new Map(names.map((i) => [i.name.toLowerCase(), i]))

const disease = computed(() => byCancer.diseases.find((d) => d.slug === route.params.cancer) || null)
const groups = computed(() => (disease.value
  ? RELATIONS.map((r) => ({ ...r, rows: disease.value.topics.filter((t) => t.relation === r.id) })).filter((r) => r.rows.length)
  : []))
const count = (d, id) => d.topics.filter((t) => t.relation === id).length
const local = (topic) => here.get(topic.toLowerCase())
const live = (topic) => {
  const item = onAria.get(topic.toLowerCase())
  return item?.onAria ? context.links.aria(item) : null
}
const pages = (row) => `p. ${row.pages.join(', ')}`
function jump(id) {
  const heading = document.getElementById(`sc-${id}`)
  heading.scrollIntoView()
  heading.focus()
}
</script>

<template>
  <div class="ag-sc container">
    <template v-if="!route.params.cancer">
      <BreadCrumbs :trail="[{ label: 'By cancer' }]" />
      <h1>Supportive care by cancer</h1>
      <p>What each ARIA disease guideline says about supportive care. {{ byCancer.status }}</p>
      <div class="table-responsive" tabindex="0" role="region" aria-label="Supportive care in each disease guideline">
        <table class="table table-bordered ag-sc-map">
          <thead>
            <tr>
              <th scope="col">Cancer and guideline</th>
              <th v-for="r in RELATIONS" :key="r.id" scope="col">{{ r.title }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in byCancer.diseases" :key="d.slug">
              <th scope="row">
                <RouterLink :to="{ name: 'sc-by-cancer', params: { cancer: d.slug } }">{{ d.name }}</RouterLink>
                <span class="ag-sc-small d-block">Version {{ d.amg.version }}, {{ d.amg.date }}</span>
              </th>
              <td v-for="r in RELATIONS" :key="r.id" :data-label="r.title">{{ count(d, r.id) }}<span class="visually-hidden"> topics</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <template v-else-if="disease">
      <BreadCrumbs :trail="[{ label: 'By cancer', to: { name: 'sc-by-cancer' } }, { label: disease.name }]" />
      <h1>{{ disease.name }}: supportive care</h1>
      <p>From {{ disease.amg.title }}, version {{ disease.amg.version }}, <span class="ag-sc-nowrap">{{ disease.amg.date }}</span>.
        <a v-if="context.links.amg(disease)" class="ag-sc-nowrap" :href="context.links.amg(disease)" target="_blank" rel="noopener">Open the guideline (PDF)</a>
      </p>
      <p class="ag-sc-small">{{ byCancer.status }}</p>
      <p v-if="groups.length > 1" class="d-print-none">On this page:
        <button v-for="group in groups" :key="group.id" type="button" class="btn btn-link" @click="jump(group.id)">{{ group.title }} ({{ group.rows.length }})</button>
      </p>
      <section v-for="group in groups" :key="group.id" class="ag-sc-card" :aria-labelledby="`sc-${group.id}`">
        <h2 :id="`sc-${group.id}`" tabindex="-1">{{ group.title }}</h2>
        <p class="ag-sc-small">{{ group.note }}</p>
        <ul class="ag-sc-map-rows">
          <li v-for="(row, i) in group.rows" :key="i">
            <h3>
              <RouterLink v-if="local(row.topic)" :to="{ name: 'sc-topic', params: { topic: local(row.topic).slug } }">{{ row.topic }}</RouterLink>
              <a v-else-if="live(row.topic)" :href="live(row.topic)" target="_blank" rel="noopener">{{ row.topic }} <i class="fas fa-external-link-alt" aria-hidden="true"></i><span class="visually-hidden"> (on ARIA Guide)</span></a>
              <template v-else>{{ row.topic }}</template>
            </h3>
            <p class="mb-1">{{ row.section }} <span class="ag-sc-small">({{ pages(row) }})</span></p>
            <blockquote>“{{ row.quote }}”</blockquote>
            <p v-if="row.note" class="ag-sc-small">{{ row.note }}</p>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
      <BreadCrumbs :trail="[{ label: 'By cancer', to: { name: 'sc-by-cancer' } }, { label: 'Not found' }]" />
      <h1>No map for this cancer</h1>
      <p><RouterLink :to="{ name: 'sc-by-cancer' }">See all cancers</RouterLink></p>
    </template>
  </div>
</template>

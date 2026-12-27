<script setup>
// ARIA's list of supportive care topics: the same headings and order; greyed where there is no page.
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { TOPICS, catalogue } from '../content.js'
import { useSupportive } from '../context.js'
import BreadCrumbs from '../components/BreadCrumbs.vue'
import ReadyTopics from '../components/ReadyTopics.vue'

const context = useSupportive()
const search = ref('')
const here = new Map(TOPICS.map((t) => [t.slug, t]))

const columns = computed(() => {
  const wanted = search.value.trim().toLowerCase()
  const keep = (item) => !wanted || item.name.toLowerCase().includes(wanted)
  return catalogue.columns.map((column) => column
    .map((group) => ({ ...group, lists: group.lists.map((list) => ({ ...list, items: list.items.filter(keep) })).filter((list) => list.items.length) }))
    .filter((group) => group.lists.length))
})
const found = computed(() => columns.value.flat().flatMap((g) => g.lists).reduce((n, l) => n + l.items.length, 0))
const aria = (item) => (item.onAria ? context.links.aria(item) : null)
</script>

<template>
  <div class="ag-sc container">
    <BreadCrumbs :trail="[{ label: 'Browse guidance' }]" />
    <h1>Supportive care guidance</h1>
    <section class="ag-sc-card" aria-labelledby="sc-ready">
      <h2 id="sc-ready">Ready to open here, as drafts</h2>
      <ReadyTopics />
    </section>
    <h2>All topics</h2>
    <div class="ag-sc-search">
      <label for="sc-search" class="form-label">Find a topic</label>
      <input id="sc-search" v-model="search" type="search" class="form-control" autocomplete="off">
      <p class="visually-hidden" role="status">{{ found }} topics shown</p>
    </div>
    <p class="ag-sc-small">Blue topics with <i class="fas fa-external-link-alt" aria-hidden="true"></i><span class="visually-hidden">an arrow sign</span> open the live ARIA Guide. Grey topics have no page yet. List as on ARIA Guide, {{ catalogue.asOf }}.</p>
    <p v-if="!found">No topic has these words.</p>
    <div class="row g-4">
      <div v-for="(column, c) in columns" :key="c" class="col-12 col-lg-6">
        <template v-for="group in column" :key="group.title">
          <h3 class="ag-menu__title">{{ group.title }}</h3>
          <template v-for="list in group.lists" :key="list.title || group.title">
            <h4 v-if="list.title">{{ list.title }}</h4>
            <ul class="ag-sc-list">
              <li v-for="item in list.items" :key="item.name">
                <RouterLink v-if="here.has(item.slug)" :to="{ name: 'sc-topic', params: { topic: item.slug } }">{{ item.name }}</RouterLink>
                <a v-else-if="aria(item)" :href="aria(item)" target="_blank" rel="noopener">{{ item.name }} <i class="fas fa-external-link-alt" aria-hidden="true"></i><span class="visually-hidden"> (on ARIA Guide, sign-in needed)</span></a>
                <span v-else class="ag-sc-off">{{ item.name }}<span class="visually-hidden"> (no page yet)</span></span>
                <span v-if="here.has(item.slug)" class="badge ag-sc-new">Ready</span>
              </li>
            </ul>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

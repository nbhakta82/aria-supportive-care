<script setup>
import { TOPICS, tools } from '../content.js'
import { useSupportive } from '../context.js'
import BreadCrumbs from '../components/BreadCrumbs.vue'

const context = useSupportive()
const published = TOPICS.map((t) => ({ ...t, url: context.links.cpr(t) })).filter((t) => t.url)
</script>

<template>
  <div class="ag-sc container">
    <BreadCrumbs :trail="[{ label: 'Tools and resources' }]" />
    <h1>Tools and resources</h1>
    <section v-for="(group, n) in tools.groups" :key="group.title" class="ag-sc-card" :aria-labelledby="`sc-group-${n}`">
      <h2 :id="`sc-group-${n}`">{{ group.title }}</h2>
      <p v-if="group.note" class="ag-sc-small">{{ group.note }}</p>
      <ul class="ag-sc-links">
        <li v-for="tool in group.items" :key="tool.url">
          <a :href="context.links.tool(tool)" target="_blank" rel="noopener">{{ tool.name }}<span class="visually-hidden"> (opens in a new window)</span></a>
          <span v-if="tool.about">{{ tool.about }}</span>
        </li>
      </ul>
    </section>
    <section v-if="published.length" class="ag-sc-card" aria-labelledby="sc-published">
      <h2 id="sc-published">Published recommendations in this prototype</h2>
      <ul class="ag-sc-links">
        <li v-for="t in published" :key="t.key">
          <a :href="t.url" target="_blank" rel="noopener">{{ t.info.title }} (PDF)</a>
          <span>Version {{ t.info.version }}, {{ t.info.updated }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
// The landing page of Supportive Care in the Care Book, after the survivorship one, with three boxes.
import { RouterLink } from 'vue-router'
import { TOPICS } from '../content.js'
import { useSupportive } from '../context.js'

const context = useSupportive()
const tiles = [
  { name: 'sc-topics', icon: 'fa-search', title: 'Browse supportive care guidance', text: 'Find advice by emergency, infection or treatment-related problem.' },
  { name: 'sc-by-cancer', icon: 'fa-ribbon', title: 'View supportive care by cancer', text: 'See the supportive care advice in each ARIA disease guideline, and the topic it belongs to.' },
  { name: 'sc-tools', icon: 'fa-tools', title: 'Tools and resources', text: 'Calculators, published recommendations and links for families.' }
]
const recent = TOPICS.filter((t) => t.info)
</script>

<template>
  <div class="ag-sc container">
    <div class="ag-sc-hero">
      <h1>Supportive care: safely through treatment</h1>
      <p>Preventing and managing the complications of childhood cancer and its treatment</p>
    </div>

    <section aria-labelledby="sc-tools-heading">
      <h2 id="sc-tools-heading">Explore supportive care</h2>
      <ul class="ag-sc-tiles">
        <li v-for="tile in tiles" :key="tile.name">
          <RouterLink class="ag-sc-tile" :to="{ name: tile.name }">
            <i class="fas" :class="tile.icon" aria-hidden="true"></i>
            <strong>{{ tile.title }}</strong>
            <span>{{ tile.text }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section v-if="recent.length" class="ag-sc-card" aria-labelledby="sc-recent">
      <h2 id="sc-recent">{{ context.preview ? 'Being reviewed in this prototype' : 'Recently updated' }}</h2>
      <ul class="ag-sc-recent">
        <li v-for="t in recent" :key="t.key">
          <RouterLink :to="{ name: 'sc-topic', params: { topic: t.slug } }">{{ t.name }}</RouterLink>
          <span class="badge ag-sc-updated">Updated: {{ t.info.updated }}</span>
          <span class="ag-sc-small">CPR version {{ t.info.version }}, {{ t.stage === 'pathway' ? 'pathway and text' : 'text' }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

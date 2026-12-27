<script setup>
// The topics that have a page here, each with its own link, format and guideline version. Used wherever topics are listed.
import { RouterLink } from 'vue-router'
import { TOPICS } from '../content.js'
</script>

<template>
  <ul class="ag-sc-recent">
    <li v-for="t in TOPICS" :key="t.key">
      <RouterLink :to="{ name: 'sc-topic', params: { topic: t.slug } }">{{ t.name }}</RouterLink>
      <span class="badge ag-sc-updated">Updated: {{ t.info.updated }}</span>
      <span class="ag-sc-small">CPR version {{ t.info.version }}, {{ t.stage === 'pathway' ? 'pathway and text' : 'text' }}</span>
    </li>
  </ul>
</template>

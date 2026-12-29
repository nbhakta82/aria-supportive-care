<script setup>
/*
 * Above a topic's drawing on the test site: that the drawing leaves lines of the CPR out, and where they are listed.
 * Only where the drawing is on screen: the text pages carry the CPR's own words. The module for ARIA does not use it.
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { TOPICS } from '../supportive/index.js'
import data from './left-out.json'

const props = defineProps({ list: { type: Object, default: () => data } })

const route = useRoute()
const shown = computed(() => {
  if (route.name !== 'sc-topic' || route.params.section) return null
  const topic = TOPICS.find((t) => t.slug === route.params.topic)
  if (topic?.stage !== 'pathway') return null // shown as text only: there is no drawing
  const count = props.list.topics.find((t) => t.slug === topic.slug)?.lines.length
  return count ? { topic, count } : null
})
</script>

<template>
  <div v-if="shown" class="container pt-3 left-out-strip">
    <div class="ag-sc-review" role="note" aria-label="What this pathway leaves out">
      <p class="mb-0"><strong>For expert review.</strong> AI helpers listed {{ shown.count }} {{ shown.count === 1 ? 'line' : 'lines' }} of the {{ shown.topic.name }} CPR that this pathway leaves out and that could do harm if the pathway alone is followed. Not checked by a clinician.{{ ' ' }}<RouterLink class="text-nowrap" :to="{ name: 'host-left-out', query: { topic: shown.topic.slug } }">See the list<span class="visually-hidden"> of what the {{ shown.topic.name }} pathway leaves out</span></RouterLink><span class="d-none d-print-inline"> (the page “What the drawings leave out” of the test site)</span></p>
    </div>
  </div>
</template>

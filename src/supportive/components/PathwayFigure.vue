<script setup>
// The clickable pathway. Its boxes carry data-opens="<section code>"; the drawing comes from scripts/pathway.mjs.
const props = defineProps({
  drawing: { type: String, required: true },
  label: { type: String, required: true }
})
const emit = defineEmits(['open'])

function target(event) {
  const box = event.target.closest?.('[data-opens], [data-panel-opens]')
  if (!box) return null
  const card = box.dataset.panel ? box.ownerDocument.getElementById(box.dataset.panel) : box
  return { code: box.dataset.opens || box.dataset.panelOpens, id: card?.id, quotes: card?.dataset.at || '' }
}
function click(event) {
  const box = target(event)
  if (box) emit('open', box.code, box.id, box.quotes)
}
function key(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  const box = target(event)
  if (!box) return
  event.preventDefault()
  emit('open', box.code, box.id, box.quotes)
}
</script>

<template>
  <!-- The drawing is a file of this project, written by the pipeline: no text from a reader ever reaches it -->
  <div class="ag-flowchart-container" role="group" :aria-label="props.label" @click="click" @keydown="key" v-html="props.drawing"></div>
</template>

<style scoped>
.ag-flowchart-container :deep([data-panel-opens]) { cursor: pointer; }
</style>

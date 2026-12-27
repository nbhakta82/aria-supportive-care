<script setup>
// The clickable pathway. Its boxes carry data-opens="<section code>"; the drawing comes from scripts/pathway.mjs.
const props = defineProps({
  drawing: { type: String, required: true },
  label: { type: String, required: true }
})
const emit = defineEmits(['open'])

function target(event) {
  return event.target.closest?.('[data-opens]')?.getAttribute('data-opens')
}
function click(event) {
  const code = target(event)
  if (code) emit('open', code)
}
function key(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  const code = target(event)
  if (!code) return
  event.preventDefault()
  emit('open', code)
}
</script>

<template>
  <!-- The drawing is a file of this project, written by the pipeline: no text from a reader ever reaches it -->
  <div class="ag-flowchart-container" role="group" :aria-label="props.label" @click="click" @keydown="key" v-html="props.drawing"></div>
</template>

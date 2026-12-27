<script setup>
// A window over the page, as ARIA's: closes with the cross, the button or Escape, and gives focus back.
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'

defineProps({ title: { type: String, required: true } })
const emit = defineEmits(['close'])
const dialog = ref(null)
const id = useId()
let before = null

onMounted(() => {
  before = document.activeElement
  if (dialog.value.showModal) dialog.value.showModal()
  else dialog.value.setAttribute('open', '')
})
onBeforeUnmount(() => before?.focus?.())
</script>

<template>
  <dialog ref="dialog" class="ag-sc-window" :aria-labelledby="id" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div class="ag-sc-window__head">
      <h2 :id="id">{{ title }}</h2>
      <button type="button" class="btn-close" aria-label="Close" @click="emit('close')"></button>
    </div>
    <div class="ag-sc-window__body"><slot /></div>
    <div class="ag-sc-window__foot"><button type="button" class="btn btn-primary" @click="emit('close')">Close</button></div>
  </dialog>
</template>

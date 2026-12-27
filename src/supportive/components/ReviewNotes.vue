<script setup>
// The open questions of a draft CPR that bear on what is shown, with a link to each question.
import { useSupportive } from '../context.js'

defineProps({
  notes: { type: Array, required: true },
  open: { type: Boolean, default: false }
})
const context = useSupportive()
</script>

<template>
  <details class="ag-sc-review" :open="open">
    <summary><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <strong>Under review:</strong> {{ notes.length }} {{ notes.length === 1 ? 'point' : 'points' }} to read before use</summary>
    <ul>
      <li v-for="p in notes" :key="p.number">
        {{ p.note }}
        <a v-if="context.review" class="ag-sc-nowrap" :href="context.review(p.number)">Question {{ p.number }}</a>
      </li>
    </ul>
  </details>
</template>

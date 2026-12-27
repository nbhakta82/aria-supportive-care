<script setup>
// The bullets of a section, each with the deeper ones inside it, however deep the CPR goes.
import { inject } from 'vue'
import { toHtml as marks } from '../engine/text.js'
import AdaptedMark from './AdaptedMark.vue'

defineProps({ items: { type: Array, required: true } })
const toHtml = inject('scHtml', marks)
</script>

<template>
  <li v-for="(item, i) in items" :key="i">
    <AdaptedMark v-if="item.row.adapted" /><span v-html="toHtml(item.row.description)"></span>
    <span v-if="item.row.level && !item.row.page" class="ag-sc-level">{{ item.row.level }}</span>
    <ul v-if="item.children.length"><ListItems :items="item.children" /></ul>
  </li>
</template>

<script setup>
import { RouterLink } from 'vue-router'
defineProps({ trail: { type: Array, required: true } })
</script>

<template>
  <nav class="ag-breadcrumb d-print-none" aria-label="Breadcrumb">
    <ol>
      <li><RouterLink to="/">Home</RouterLink></li>
      <li><RouterLink :to="{ name: 'sc-landing' }" exact-active-class="">Supportive care</RouterLink></li>
      <li v-for="(step, i) in trail" :key="step.label" :aria-current="i === trail.length - 1 ? 'page' : undefined">
        <RouterLink v-if="step.to" :to="step.to" exact-active-class="">{{ step.label }}</RouterLink>
        <template v-else>{{ step.label }}</template>
      </li>
    </ol>
  </nav>
</template>

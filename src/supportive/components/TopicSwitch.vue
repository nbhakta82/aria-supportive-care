<script setup>
// From one topic to another without going back to the list. Topics that this topic's guideline refers to come first.
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { TOPICS } from '../content.js'

const props = defineProps({ topic: { type: Object, required: true } })
const route = useRoute()
const box = ref(null)
const others = computed(() => TOPICS.filter((t) => t.key !== props.topic.key))
const named = computed(() => (props.topic.related || []).map((r) => ({ ...r, topic: TOPICS.find((t) => t.key === r.key) })).filter((r) => r.topic))
const rest = computed(() => others.value.filter((t) => !named.value.some((r) => r.key === t.key)))

const close = () => { if (box.value) box.value.open = false }
watch(() => route.fullPath, close)
function escape() {
  if (!box.value.open) return
  close()
  box.value.querySelector('summary').focus()
}
const leave = (event) => { if (!event.relatedTarget || !box.value.contains(event.relatedTarget)) close() }
</script>

<template>
  <details v-if="others.length" ref="box" class="topic-switch d-print-none" @keydown.esc="escape" @focusout="leave">
    <summary class="btn btn-sm btn-outline-primary"><span>Other topics</span> <i class="fas fa-chevron-down" aria-hidden="true"></i></summary>
    <div class="topic-switch__list" tabindex="-1">
      <template v-if="named.length">
        <p class="ag-sc-small">Named in this guideline</p>
        <ul>
          <li v-for="r in named" :key="r.key"><RouterLink :to="{ name: 'sc-topic', params: { topic: r.topic.slug } }">{{ r.topic.name }}</RouterLink> <span class="ag-sc-small">{{ r.why }}</span></li>
        </ul>
      </template>
      <p v-if="named.length && rest.length" class="ag-sc-small">Also ready</p>
      <ul>
        <li v-for="t in rest" :key="t.key"><RouterLink :to="{ name: 'sc-topic', params: { topic: t.slug } }">{{ t.name }}</RouterLink></li>
        <li><RouterLink :to="{ name: 'sc-topics' }">All supportive care topics</RouterLink></li>
      </ul>
    </div>
  </details>
</template>

<style scoped>
.topic-switch { position: relative; }
.topic-switch summary { min-width: 5.5rem; border-radius: 1rem; font-weight: 600; list-style: none; }
.topic-switch summary i { font-size: .8rem; }
.topic-switch summary::-webkit-details-marker { display: none; }
.topic-switch__list { position: absolute; top: calc(100% + .5rem); right: 0; z-index: 10; width: max-content; max-width: min(22rem, calc(100vw - 2rem)); padding: 1rem; border-radius: .5rem; background: #ffffff; box-shadow: 0 .4rem 1rem #00000040; }
.topic-switch__list:focus { outline: none; }
.topic-switch__list p { margin: 0 0 .25rem; }
.topic-switch__list ul { margin: 0; padding: 0; list-style: none; }
.topic-switch__list ul + p { margin-top: .75rem; }
.topic-switch__list a { display: inline-block; padding: .5rem 0; font-weight: 600; text-decoration: none; }
.topic-switch__list a:hover { text-decoration: underline; }
@media (max-width: 767.98px) {
  /* The list spans the screen under the button, wherever in the row the button stands */
  .topic-switch { position: static; }
  .topic-switch__list { top: auto; right: 1rem; left: 1rem; width: auto; max-width: none; margin-top: .5rem; }
  .topic-switch summary { display: flex; align-items: center; justify-content: center; gap: .35rem; min-height: 2.5rem; }
}
</style>

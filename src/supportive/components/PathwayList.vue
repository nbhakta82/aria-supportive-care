<script setup>
// The pathway on a narrow screen: the boxes of the drawing as cards, readable without zooming.
const props = defineProps({
  items: { type: Array, required: true },
  label: { type: String, required: true }
})
const emit = defineEmits(['open'])

function go(id) {
  const card = document.getElementById(`step-${id}`)
  card?.scrollIntoView({ block: 'start' })
  card?.focus({ preventScroll: true })
}
const open = (item) => { if (item.opens) emit('open', item.opens, item.id, item.source) }
</script>

<template>
  <ol class="ag-sc-steps" :aria-label="props.label">
    <li v-for="item in props.items" :id="`step-${item.id}`" :key="item.id" tabindex="-1" class="ag-sc-step" :class="`ag-sc-step--${item.kind}`" :data-step-opens="item.opens || undefined" @click="open(item)">
      <p v-for="condition in item.under" :key="condition.question" class="ag-sc-step__under"><strong>{{ condition.answer }}</strong> “{{ condition.question }}”</p>
      <p v-if="item.either.length" class="ag-sc-step__under">
        <template v-for="(way, i) in item.either" :key="way.question"><template v-if="i"> or </template><strong>{{ way.answer }}</strong> “{{ way.question }}”</template>
      </p>
      <h3 v-if="item.opens">
        <button type="button" @click.stop="open(item)">{{ item.title }} <i class="fas fa-chevron-right" aria-hidden="true"></i></button>
      </h3>
      <h3 v-else-if="item.kind === 'adaptation'">{{ item.title }}</h3>
      <h3 v-else-if="item.kind === 'tool'"><a :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.title }}<span class="visually-hidden"> (opens in a new window)</span></a></h3>
      <p v-else-if="item.kind === 'decision'" class="ag-sc-step__question">{{ item.title }}</p>
      <p v-for="(text, i) in item.text" :key="i">{{ text }}</p>
      <ul v-if="item.answers.length">
        <li v-for="answer in item.answers" :key="answer.answer">
          <button type="button" @click.stop="go(answer.to)"><strong>{{ answer.answer }}</strong>: {{ answer.name }}</button>
        </li>
      </ul>
    </li>
  </ol>
</template>

<style scoped>
.ag-sc-steps { margin: 0 0 1rem; padding: 0; list-style: none; }
.ag-sc-step { margin-bottom: 1rem; padding: 1rem; border-radius: .5rem; background: #ffffff; box-shadow: 0 .2rem .4rem #00000026; scroll-margin-top: .75rem; }
.ag-sc-step p:last-child, .ag-sc-step ul:last-child { margin-bottom: 0; }
.ag-sc-step h3 { margin-bottom: .5rem; font-size: 1.2rem; }
.ag-sc-step h3 button { display: flex; align-items: center; justify-content: space-between; gap: .5rem; width: 100%; padding: 0; border: 0; background: none; color: #712d91; font-weight: 600; text-align: left; }
.ag-sc-step[data-step-opens] { border-top: .4rem solid #e3d5e9; cursor: pointer; }
.ag-sc-step--decision { border: 2px solid #712d91; }
.ag-sc-step__question { font-weight: 600; }
.ag-sc-step__under { margin-bottom: .5rem; color: #495057; font-size: .9rem; }
.ag-sc-step--adaptation { border: 1px solid #c10f3a; }
.ag-sc-step--adaptation h3 { color: #712d91; }
.ag-sc-step--note { background: #f5f5f5; box-shadow: none; }
.ag-sc-step--text { background: none; box-shadow: none; padding: 0; font-size: .9rem; }
.ag-sc-step ul { padding: 0; list-style: none; }
.ag-sc-step ul button { width: 100%; min-height: 2.5rem; margin-bottom: .5rem; padding: .5rem 1rem; border: 1px solid #712d91; border-radius: .5rem; background: #ffffff; color: #212529; text-align: left; }
</style>

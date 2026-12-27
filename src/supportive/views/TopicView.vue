<script setup>
// A supportive care topic, as ARIA shows one: title, Updated, the pathway (after global review) and the tabs of text.
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { picture } from '../content.js'
import { useSupportive } from '../context.js'
import BreadCrumbs from '../components/BreadCrumbs.vue'
import PathwayFigure from '../components/PathwayFigure.vue'
import PathwayList from '../components/PathwayList.vue'
import ReviewNotes from '../components/ReviewNotes.vue'
import TextRows from '../components/TextRows.vue'
import TopicSwitch from '../components/TopicSwitch.vue'
import WindowBox from '../components/WindowBox.vue'

const DISCLAIMER = "The published Clinical Practice Recommendations supersede anything shown here that differs from them. Do not use this information on its own; it does not replace the treating clinician's judgment."
const context = useSupportive()
const route = useRoute()
const router = useRouter()
const read = shallowRef(null)
const failed = ref(false)
const about = ref(false)
const heading = ref(null)
const tabs = ref(null)
// The box a reader last opened: coming back returns to it, and its section points at the words it rests on
const last = ref(null)
const drawingOnPhone = ref(false)
const below = ref(false)

const topic = computed(() => context.bySlug[route.params.topic])
watch(topic, async (t) => {
  read.value = null
  failed.value = false
  drawingOnPhone.value = false
  if (!t) return
  try {
    const loaded = await context.read(t.key)
    if (topic.value === t) read.value = loaded
  } catch {
    failed.value = true
  }
}, { immediate: true })

const code = computed(() => String(route.params.section || '').toUpperCase())
const current = computed(() => read.value?.byCode.get(code.value) || null)
const onPathway = computed(() => !code.value && Boolean(read.value?.pathway))
// A text topic opens on its first tab
const shown = computed(() => current.value || (!code.value && !onPathway.value && read.value ? read.value.byCode.values().next().value : null))
const unknown = computed(() => Boolean(read.value && code.value && !current.value))

const to = (section) => ({ name: 'sc-topic', params: { topic: topic.value.slug, section: section?.toLowerCase() } })
function open(section, box, source) {
  // A card of the list hands on the box's whole source; the drawing hands on the quoted words
  const words = String(source || '').includes('"') ? [...source.matchAll(/"([^"]{12,})"/g)].map((m) => m[1]) : String(source || '').split('|')
  last.value = box ? { slug: topic.value.slug, id: box, section, words: words.filter(Boolean) } : null
  router.push(to(section))
}
const points = computed(() => topic.value?.review_points || [])
const notes = computed(() => points.value.filter((p) => (onPathway.value ? p.pathway : p.sections?.includes(shown.value?.section.code))))
const published = computed(() => context.links.cpr(topic.value))
const onResources = computed(() => shown.value?.tab.code === 'SUPP6')
const sectionLinks = computed(() => Object.entries(topic.value?.sectionLinks || {}).map(([words, section]) => ({ words, section, href: router.resolve(to(section)).href })))

const plain = (text) => String(text).replace(/[“”"*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
let marked = null
function pointAt(words) {
  marked?.classList.remove('ag-sc-at')
  marked = null
  below.value = false
  const card = heading.value?.closest('.ag-content')
  if (!card || !words.length) return
  const parts = [...card.querySelectorAll('.ag-sc-rows :is(p, li, td, th, h3, h4)')]
  const own = (el) => plain([...el.childNodes].filter((c) => c.nodeName !== 'UL' && c.nodeName !== 'OL').map((c) => c.textContent).join(''))
  for (const quote of words) {
    const wanted = plain(quote).replace(/[.:;,]$/, '').slice(0, 60)
    marked = parts.find((el) => own(el).includes(wanted)) || null
    if (marked) break
  }
  if (!marked) return
  marked.classList.add('ag-sc-at')
  // Measured from the heading, where the page lands, not from where a scroll still under way happens to be
  below.value = marked.getBoundingClientRect().bottom - heading.value.getBoundingClientRect().top > window.innerHeight * 0.8
}
const goToMarked = () => marked?.scrollIntoView({ block: 'center' })

function returnToBox() {
  if (!onPathway.value || last.value?.slug !== topic.value?.slug) return false
  const { id } = last.value
  const shownOf = [document.getElementById(`step-${id}`), document.getElementById(id)].find((el) => el?.getClientRects().length)
  if (!shownOf) return false
  shownOf.scrollIntoView({ block: 'center' })
  ;(shownOf.querySelector('button') || shownOf).focus({ preventScroll: true })
  return true
}

watch(code, async () => {
  await nextTick()
  // After the host app's own scrolling: land on the tabs, or on a phone on the chosen heading itself
  setTimeout(() => {
    if (code.value) {
      const phone = window.matchMedia?.('(max-width: 767.98px)').matches
      ;(phone ? heading.value : tabs.value)?.scrollIntoView?.()
      pointAt(last.value?.section?.toUpperCase() === code.value ? last.value.words : [])
    } else if (returnToBox()) return
    heading.value?.focus({ preventScroll: Boolean(code.value) })
  })
})
</script>

<template>
  <div class="ag-sc container">
    <template v-if="!topic">
      <BreadCrumbs :trail="[{ label: 'Browse guidance', to: { name: 'sc-topics' } }, { label: 'Not found' }]" />
      <h1>No page for this topic</h1>
      <p><RouterLink :to="{ name: 'sc-topics' }">See all supportive care topics</RouterLink></p>
    </template>

    <template v-else>
      <div class="ag-sc-title">
        <h1>{{ topic.name }}</h1>
        <span class="badge ag-sc-updated">Updated: {{ topic.info.updated }}</span>
        <span v-if="!topic.reviewed" class="badge ag-sc-draft">Draft, not reviewed: not for clinical use</span>
        <button type="button" class="ag-sc-info d-print-none" aria-haspopup="dialog" aria-label="About this guidance" @click="about = true"><i class="fas fa-info-circle" aria-hidden="true"></i></button>
        <div v-if="read" class="ag-flowchart-button d-print-none">
          <TopicSwitch :topic="topic" />
          <RouterLink v-if="read.pathway" class="btn btn-sm btn-outline-primary" active-class="" exact-active-class="" :class="{ disabled: onPathway }" :to="to()" :aria-current="onPathway ? 'page' : undefined" :aria-disabled="onPathway || undefined">Pathway</RouterLink>
          <RouterLink class="btn btn-sm btn-primary" active-class="" exact-active-class="" :class="{ disabled: onResources }" :to="to('RESOURCES')" :aria-current="onResources ? 'page' : undefined" :aria-disabled="onResources || undefined">Resources</RouterLink>
        </div>
      </div>

      <p v-if="failed" role="alert">This topic could not be loaded. Load the page again.</p>
      <p v-else-if="!read" role="status">Loading…</p>

      <template v-else>
        <!-- As on ARIA, the pathway stands alone: tabs come with the text -->
        <nav v-if="!onPathway" ref="tabs" class="ag-site-nav d-print-none" aria-label="Parts of this topic">
          <ul class="nav nav-pills nav-fill">
            <li v-for="tab in read.tabs.filter((t) => t.code !== 'SUPP6' || !read.pathway)" :key="tab.code" class="nav-item">
              <RouterLink class="nav-link" active-class="" exact-active-class="" :class="{ active: shown?.tab.code === tab.code }" :aria-current="shown?.tab.code === tab.code ? 'true' : undefined" :to="to(tab.sections[0].code)">
                <i class="fas" :class="tab.icon" aria-hidden="true"></i> <span>{{ tab.label }}</span>
              </RouterLink>
            </li>
          </ul>
        </nav>

        <p v-if="unknown" role="alert">This topic has no part called "{{ route.params.section }}". <RouterLink :to="to()">Open the topic</RouterLink></p>

        <template v-if="onPathway">
          <h2 ref="heading" tabindex="-1" class="visually-hidden">Pathway</h2>
          <ReviewNotes v-if="notes.length" :notes="notes" />
          <p class="d-lg-none d-print-none">Read as text: <RouterLink v-if="topic.start" :to="to(topic.start.section)">{{ topic.start.label }}</RouterLink><template v-if="topic.start"> or </template><RouterLink :to="to(read.tabs[0].sections[0].code)">from the beginning</RouterLink>.
            <button v-if="read.list" type="button" class="btn btn-sm btn-outline-primary ag-sc-view" @click="drawingOnPhone = !drawingOnPhone">{{ drawingOnPhone ? 'Show as a list' : 'Show the whole drawing' }}</button>
          </p>
          <!-- A narrow screen gets the boxes as a list it can read; the drawing stays one tap away -->
          <PathwayList v-if="read.list && !drawingOnPhone" class="d-lg-none d-print-none" :items="read.list" :label="`${topic.name}: management pathway`" @open="open" />
          <PathwayFigure :class="{ 'd-none d-lg-block d-print-block': read.list && !drawingOnPhone }" :drawing="read.pathway" :label="`${topic.name}: management pathway`" @open="open" />
        </template>

        <div v-else-if="shown" class="ag-content-wrap">
          <nav class="ag-sidebar d-print-none" :aria-label="`Parts of ${shown.tab.label}`">
            <ul>
              <li v-for="section in shown.tab.sections" :key="section.code">
                <RouterLink active-class="" exact-active-class="" :class="{ active: section.code === shown.section.code }" :aria-current="section.code === shown.section.code ? 'page' : undefined" :to="to(section.code)">{{ section.label }}</RouterLink>
              </li>
            </ul>
          </nav>
          <div class="ag-content-col">
            <section class="card ag-content" :aria-labelledby="`sc-${shown.section.code}`">
              <div class="card-body">
                <h2 :id="`sc-${shown.section.code}`" ref="heading" tabindex="-1">{{ shown.section.label }}</h2>
                <p v-if="below" class="d-print-none"><button type="button" class="btn btn-sm btn-outline-primary" @click="goToMarked">Go to the highlighted text <i class="fas fa-arrow-down" aria-hidden="true"></i></button></p>
                <ReviewNotes v-if="notes.length" :key="shown.section.code" :notes="notes" open />
                <TextRows :rows="shown.section.rows" :links="sectionLinks" :picture="(file) => picture(topic.key, file)" @section="open" />
                <p v-if="shown.section.rows.at(-1)?.page" class="ag-sc-source">From page {{ [...new Set(shown.section.rows.map((r) => r.page))].join(', ') }} of the CPR.</p>
              </div>
            </section>
          </div>
        </div>

        <!-- ARIA shows no disclaimer under a pathway: it stands in the window behind the information button -->
        <p v-if="!onPathway" class="ag-sc-disclaimer">
          {{ DISCLAIMER }}
          <a v-if="published" :href="published" target="_blank" rel="noopener">Open the full CPR (PDF)</a>
        </p>
      </template>

      <WindowBox v-if="about && read" title="About this guidance" @close="about = false">
        <p>ARIA Guide CPR version {{ topic.info.version }}, {{ topic.info.updated }}.</p>
        <p>{{ topic.review.note }}</p>
        <p>{{ DISCLAIMER }}</p>
        <p v-if="published"><a :href="published" target="_blank" rel="noopener">Open the full CPR (PDF)</a></p>
        <details v-for="part in read.about" :key="part.title">
          <summary>{{ part.title }}</summary>
          <TextRows :rows="part.sectiondetails" />
        </details>
      </WindowBox>
    </template>
  </div>
</template>

<style scoped>
@media (max-width: 359.98px) { .ag-flowchart-button { flex-wrap: wrap; } }
/* Some air above the heading when a tap in the pathway lands on it */
.ag-content h2 { scroll-margin-top: .75rem; }
/* The words the box just opened rests on */
.ag-content :deep(.ag-sc-at) { background: #fef2cf; }
.ag-sc-view { margin-top: .5rem; min-height: 2.5rem; }
</style>

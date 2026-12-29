<script setup>
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AriaFooter from './AriaFooter.vue'
import AriaHeader from './AriaHeader.vue'
import LeftOutStrip from './LeftOutStrip.vue'

defineProps({ repo: { type: Object, required: true } })

const route = useRoute()
const main = ref(null)

// A plain #main-content link would be read as a route by the hash router
function skip() {
  main.value.focus()
  main.value.scrollIntoView()
}

// After following a link in the header or footer, move keyboard users to the new page
watch(() => route.path, async () => {
  const from = document.activeElement
  await nextTick()
  if (!main.value.contains(document.activeElement) && from !== document.body) main.value.focus({ preventScroll: true })
})
</script>

<template>
  <a class="skip-link d-print-none" href="#main-content" @click.prevent="skip">Skip to main content</a>
  <AriaHeader />
  <p class="d-none d-print-block"><strong>Prototype for testing. Not for clinical use. Not reviewed by a clinician or pharmacist.</strong></p>
  <main id="main-content" ref="main" tabindex="-1">
    <LeftOutStrip />
    <RouterView />
  </main>
  <AriaFooter :repo="repo" />
</template>

<style>
#app { display: flex; flex-direction: column; min-height: 100vh; }
#app > main { flex: 1; min-height: 80vh; }
#app > main:focus { outline: none; }
@media (min-width: 992px) { #app .container { max-width: 1300px; padding-inline: 15px; } }
.skip-link { position: absolute; top: -10rem; left: 0.5rem; z-index: 1100; padding: 0.5rem 1rem; border-radius: 0.25rem; background: #fff; font-weight: 600; }
.skip-link:focus { top: 0.5rem; }
</style>

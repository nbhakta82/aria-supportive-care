import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './aria-theme.css'
import { BASE, createSupportiveCare } from '../supportive/index.js'
import App from './App.vue'
import HomeView from './HomeView.vue'
import NotInPrototype from './NotInPrototype.vue'

const repo = { owner: 'nbhakta82', name: 'aria-supportive-care' }
const ARIA = 'https://aria.stjude.org'
const files = import.meta.env.VITE_FILES || import.meta.env.BASE_URL
const pages = createSupportiveCare({
  preview: true,
  links: {
    aria: () => `${ARIA}/care-book`,
    cpr: (topic) => `${files}cpr/${topic.key}.pdf`,
    amg: (disease) => disease.amg.url || null
  },
  review: (number) => `#/review?q=${number}`
})

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'host-home', component: HomeView },
    { path: '/care-book', redirect: BASE },
    ...pages.routes,
    { path: '/team', name: 'host-team', component: () => import('./TeamView.vue'), props: { repo }, meta: { title: 'Who is working' } },
    { path: '/review', name: 'host-review', component: () => import('./ReviewView.vue'), meta: { title: 'Questions for clinical experts' } },
    { path: '/:pathMatch(.*)*', name: 'host-missing', component: NotInPrototype }
  ],
  scrollBehavior: (to, from, saved) => saved || (to.path !== from.path ? { top: 0 } : false)
})
router.afterEach((to) => {
  const topic = pages.context.bySlug[to.params.topic]
  const title = topic?.name || to.meta.title
  document.title = `${title ? `${title} | ` : ''}ARIA Guide prototype`
})

createApp(App, { repo }).use(router).use(pages).mount('#app')

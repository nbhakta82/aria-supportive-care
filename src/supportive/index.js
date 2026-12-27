/*
 * The supportive care pages as a module for ARIA. It adds routes and changes nothing else.
 *   createSupportiveCare({ load, links, review, preview, base })
 * load(key)    { documents, pathway, boxes } of a topic; default: the files of content/. In ARIA: its document store.
 *              boxes is the pathway.json of the drawing; without it a narrow screen shows the drawing only.
 * links        { aria(item), cpr(topic), amg(disease), tool(tool) } -> an address, or null to leave the link out.
 * review(n)    the address of a question for experts; leave out in production.
 * preview      true on a test site.
 * base         where the pages live. ARIA 6.3.0 already uses the default for its topic view: see docs/INTEGRATION.md.
 */
import './styles/supportive.css'
import { TOPICS, loadTopic } from './content.js'
import { PAGES } from './context.js'
import { readTopic } from './engine/topic.js'
import { asList } from './engine/pathway.js'

export { TOPICS }
export const BASE = '/care-book/supportive-care'

export function createSupportiveCare(options = {}) {
  const load = options.load || loadTopic
  const kept = new Map()
  const context = {
    preview: Boolean(options.preview),
    review: options.review || null,
    links: { aria: () => null, cpr: () => null, amg: () => null, tool: (t) => t.url, ...options.links },
    bySlug: Object.fromEntries(TOPICS.map((t) => [t.slug, t])),
    read(key) {
      const topic = TOPICS.find((t) => t.key === key)
      if (!topic) return Promise.reject(new Error(`Unknown topic: ${key}`))
      if (!kept.has(key)) {
        kept.set(key, Promise.resolve().then(() => load(key)).then(({ documents, pathway, boxes }) => {
          const read = readTopic(topic, documents)
          if (!read.tabs.length) throw new Error(`No text in the documents of ${key}`)
          const drawn = topic.stage === 'pathway' ? pathway : null
          return { ...read, pathway: drawn, list: drawn && boxes ? asList(boxes) : null }
        }).catch((error) => {
          kept.delete(key)
          throw error
        }))
      }
      return kept.get(key)
    }
  }
  const base = options.base || BASE
  const page = (path, name, view, title) => ({ path: `${base}${path}`, name, component: view, meta: { host: 'care-book', title, requiresAuth: true } })
  return {
    context,
    routes: [
      page('', 'sc-landing', () => import('./views/LandingView.vue'), 'Supportive care'),
      page('/topics', 'sc-topics', () => import('./views/TopicsView.vue'), 'Supportive care guidance'),
      page('/topics/:topic/:section?', 'sc-topic', () => import('./views/TopicView.vue'), 'Supportive care'),
      page('/by-cancer/:cancer?', 'sc-by-cancer', () => import('./views/ByCancerView.vue'), 'Supportive care by cancer'),
      page('/tools', 'sc-tools', () => import('./views/ToolsView.vue'), 'Supportive care tools')
    ],
    install(app) { app.provide(PAGES, context) }
  }
}

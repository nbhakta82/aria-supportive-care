// What the pages read: the documents of each topic (ARIA's format), their settings, pathway drawing and pictures.
const topicFiles = import.meta.glob('../../content/*/topic.json', { eager: true, import: 'default' })
const infoFiles = import.meta.glob('../../content/*/cpr-info.json', { eager: true, import: 'default' })
const documentFiles = import.meta.glob('../../content/*/documents/*.json', { import: 'default' })
const pathwayFiles = import.meta.glob('../../content/*/pathway.svg', { query: '?raw', import: 'default' })
const pictureFiles = import.meta.glob('../../content/*/documents/*.png', { eager: true, query: '?url', import: 'default' })
const reviewFiles = import.meta.glob('../../content/*/review.json', { eager: true, import: 'default' })

import catalogue from '../../content/carebook/catalogue.json'
import byCancer from '../../content/carebook/by-cancer.json'
import tools from '../../content/carebook/tools.json'

export { catalogue, byCancer, tools }

const keyOf = (path) => path.split('/content/')[1].split('/')[0]

export const TOPICS = Object.entries(topicFiles).map(([path, topic]) => {
  const key = keyOf(path)
  return { ...topic, info: infoFiles[`../../content/${key}/cpr-info.json`], review_points: reviewFiles[`../../content/${key}/review.json`]?.points || [] }
})

export async function loadTopic(key) {
  const wanted = Object.entries(documentFiles).filter(([path]) => keyOf(path) === key)
  const documents = Object.fromEntries(await Promise.all(wanted.map(async ([path, load]) => [path.split('/').pop().replace('.json', ''), await load()])))
  const drawing = pathwayFiles[`../../content/${key}/pathway.svg`]
  return { documents, pathway: drawing ? await drawing() : null }
}

export const picture = (key, file) => pictureFiles[`../../content/${key}/documents/${file}`] || null

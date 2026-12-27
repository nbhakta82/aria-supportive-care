// The stand-in frame's "Select a Disease" menu, as on ARIA. A disease with a supportive care map opens it.
import { byCancer } from '../supportive/content.js'

const slugOf = (name) => byCancer.diseases.find((d) => d.name.toLowerCase() === name.toLowerCase())?.slug || null

export const MENU = [
  [{ title: 'Leukemia', icon: 'fa-tint', items: ['Acute Lymphoblastic Leukemia', 'Acute Myelocytic Leukemia', 'Acute Promyelocytic Leukemia'] },
    { title: 'Lymphoma', icon: 'fa-disease', items: ['Anaplastic Large Cell Lymphoma', 'Acute Lymphoblastic Lymphoma', 'Burkitt Lymphoma', 'Diffuse Large B-Cell Lymphoma', 'Hodgkin Lymphoma'] }],
  [{ title: 'Solid Tumor', icon: 'fa-bacterium', items: ['Ewing Sarcoma', 'Germ Cell Tumor', 'Hepatoblastoma', 'Neuroblastoma', 'Nasopharyngeal Carcinoma', 'Osteosarcoma', 'Retinoblastoma Bilateral', 'Retinoblastoma Unilateral', 'Rhabdomyosarcoma', 'Wilms Tumor'] }],
  [{ title: 'CNS Tumor', icon: 'fa-brain', items: ['Diffuse Pontine Glioma', 'Ependymoma', 'Glioblastoma Multiforme', 'High-Grade Glioma', 'Low-Grade Glioma', 'Medulloblastoma', 'Primary CNS Germ Cell Tumor'] },
    { title: 'Miscellaneous Tumor', icon: 'fa-virus', items: ['Langerhans Cell Histiocytosis'] }]
].map((column) => column.map((g) => ({ ...g, items: g.items.map((name) => ({ name, slug: slugOf(name) })) })))

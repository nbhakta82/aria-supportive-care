// ARIA's documents of one topic, put in the order the page shows them: tabs, the sections of each, their rows.
// ARIA's own icons for these tabs (its public code, 6.3.0)
export const TAB_ICONS = {
  SUPP2: 'fa-stethoscope', SUPP3: 'fa-exclamation-triangle', SUPP4: 'fa-prescription-bottle-alt', SUPP5: 'fa-clipboard-check',
  SUPP6: 'fa-hand-holding-heart', SUPP7: 'fa-prescription-bottle-alt', SUPP15: 'fa-book-medical'
}

export function readTopic(topic, documents) {
  const item = documents.CAREBOOK_ENTRY?.carebook_val?.itemCode
  const sections = []
  for (const document of Object.values(documents)) {
    for (const [name, list] of Object.entries(document)) {
      if (!name.startsWith('supportive_care') || !Array.isArray(list)) continue
      for (const entry of list.filter((e) => e.itemCode === item)) {
        for (const value of Object.values(entry)) {
          if (!Array.isArray(value)) continue
          for (const s of value) {
            sections.push({ code: s.sidebarCategoryCode, label: s.sidebarCategory, tab: s.subMenu, rows: s.sectiondetails || s.landingPageFullDetail || [] })
          }
        }
      }
    }
  }
  const tabs = topic.tabs
    .map((tab) => {
      const order = [...tab.sections.map((s) => s.code), 'REFERENCES']
      const own = sections.filter((s) => s.tab === tab.code).sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code))
      return { code: tab.code, label: tab.label, icon: TAB_ICONS[tab.code] || 'fa-file', sections: own }
    })
    .filter((tab) => tab.sections.length)
  const byCode = new Map(tabs.flatMap((tab) => tab.sections.map((section) => [section.code, { tab, section }])))
  return { tabs, byCode, about: documents.ABOUT?.sections || [] }
}

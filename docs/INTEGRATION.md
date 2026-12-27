# Integration guide

For the ARIA development team. Start with the [handoff](HANDOFF.md). Read from the public production bundle of ARIA 6.3.0 in December 2026; ARIA's source code was not used.

Two ways, both using the same documents.

| | A. Documents and drawing into ARIA's view | B. The module |
|---|---|---|
| What you do | Load the documents, add one flowchart component | Copy `src/supportive/`, register its routes |
| What users get | ARIA's present topic pages with methotrexate in them | The pages of the preview |
| Not in A | Adapted symbols, merged table cells shown once, deep links, landing page, by cancer, tools | |

## The documents

In `content/METH_SUPP/documents/`, one file per ARIA document, each with `_id` and the list inside named as ARIA names it.

The table shows methotrexate. Pancreatitis and sepsis have the same documents; sepsis also has `SUPPORTIVE_CARE_TREATMENT` (`SUPP4`, shown as "Initial Management"). Their sections stand in each topic's `topic.json`. A bullet can have four levels (`bulletHierarchy` 1 to 4, sepsis Nutrition): check that ARIA shows the fourth.

| Document | List | Sections |
|---|---|---|
| `SUPPORTIVE_CARE` | `supportive_care_val` | Background (`SUPP15`, `landingPageFullDetail`) |
| `SUPPORTIVE_CARE_PREVENTION_N_PROPHYLAXIS` | `supportive_care_prevention_n_prophylaxis_val` | `INDICATIONS`, `BEFORE`, `DURING`, `AFTER` |
| `SUPPORTIVE_CARE_DIAGNOSIS` | `supportive_care_diagnosis_val` | `DELAYED`, `AKI` |
| `SUPPORTIVE_CARE_MANAGEMENT` | `supportive_care_management_val` | `PRINCIPLES`, `GLUCARPIDASE`, `FOLINIC`, `EXTRACORPOREAL` |
| `SUPPORTIVE_CARE_MONITORING_N_ASSESSMENT` | `supportive_care_monitoring_n_assessment_val` | `MONITORING` |
| `SUPPORTIVE_CARE_RESOURCES` | `supportive_care_resources_val` | `RESOURCES`, `REFERENCES` |
| `CAREBOOK_ENTRY` | | The topic's `carebook_val` item and tab rows; merge into `CAREBOOK` |
| `ABOUT` | | Front matter of the CPR, module only |

Each entry carries `itemCode`: the placeholder `METH_SUPP` until ARIA assigns one (set `itemCode` in `topic.json` and build again). Add these rows to ARIA's documents and remove the old methotrexate rows for the same `itemCode`; do not add new tab rows where ARIA's `itemCodeMapList` can name the topic.

Fields ARIA ignores: `blockId`, `page` (for tracing to the CPR), `adapted` (the CPR's adapted symbol; ARIA would need to draw it), `rowMerge` (a cell the CPR merges downwards is repeated in each row so that ARIA shows it), `figure`, `heading`, `level`.

## Way A: the pathway in ARIA

1. Add a component like `TumorLysisSyndromeFlowChart` that holds `content/METH_SUPP/pathway.svg` inline. Every clickable group has `data-aria-target="<SECTION>_<label>"`: emit that string as the existing charts emit theirs. ARIA opens the section by the part before `_`, which is our `sidebarCategoryCode`.
2. Add methotrexate's `itemCode` to the codes that open on a chart (`1, 14, 4, 6` in 6.3.0).
3. Keep the SVG's `role="button"`, `tabindex` and `aria-label`, and add Enter and Space, which ARIA's present charts do not handle.
4. The Resources button opens `SUPP6`, as for the other charts.
5. Put CPR 1.6 into the Library (`METH_SUPP`) with its date, so that the "Updated" badge follows.

## Way B: the module

1. Copy `src/supportive/`, `content/`, `scripts/check-content.mjs`, `scripts/pathway.mjs` and `tests/`. Leave `src/host/` behind. Without Vite use `npm run build:lib` and import `dist-lib/supportive-care.js` and `.css`.
2. No new packages: Vue, Vue Router, Bootstrap and Font Awesome come from ARIA.
3. Register it behind a feature flag:

```js
import { createSupportiveCare } from './supportive'

const supportive = createSupportiveCare({
  base: '/care-book/supportive',          // ARIA 6.3.0 uses /care-book/supportive-care for its topic view
  load: (key) => fromStore(key),          // { documents, pathway, boxes }; boxes is pathway.json, for the phone list; leave out to use content/
  links: {
    aria: (item) => ariaTopicAddress(item),   // ARIA's own way to a topic it already has, or null
    cpr: (topic) => libraryPdfAddress(topic.key),
    amg: (disease) => disease.amg.url
  }
  // review: leave out in production, then no page links to the questions
})
router.addRoute(...)                      // or spread supportive.routes before ARIA's routes
app.use(supportive)
```

`fromStore`, `ariaTopicAddress` and `libraryPdfAddress` stand for ARIA's functions. `preview` adds wording for a test site. Every route has `meta.requiresAuth`. Styles apply inside `.ag-sc` only.

The pathway is inserted as markup. It is written by `scripts/pathway.mjs`, which escapes all text. If ARIA loads drawings from its store instead, treat them as code: only publish drawings from this pipeline.

## Before production

See the [release gates](HANDOFF.md#3-release-gates) and [SECURITY.md](../SECURITY.md).

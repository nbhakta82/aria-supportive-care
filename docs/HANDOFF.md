# Engineering handoff: supportive care pages for the ARIA Guide

Start here if you review this code or put it into ARIA.

| | |
|---|---|
| **What it is** | A front-end module (Vue 3, plain JavaScript) that shows supportive care topics from ARIA-format JSON documents, a pipeline that writes those documents from a CPR, and drawn pathways. Graphical topics: methotrexate-related nephrotoxicity, pancreatitis, sepsis |
| **State** | Prototype, version 0.2.1. **Not approved for clinical use**; see [release gates](#3-release-gates) |
| **Fits** | ARIA Guide 6.3.0: Vue 3.5, Vue Router 4.5, Bootstrap 5.3, Font Awesome 5 |
| **Back end** | None. No database, no new service, no secrets |
| **Data stored** | None by the module |
| **New packages** | None at run time |
| **Try it** | https://nbhakta82.github.io/aria-supportive-care/, or `npm ci && npm run dev` |

**Read this first.** The connection points were worked out from ARIA's public production bundle in December 2026, not from its source code. Confirm each name before you rely on it: [section 5](#5-please-confirm).

## 1. What is in it

| Page | Route name | Path |
|---|---|---|
| Landing (three boxes) | `sc-landing` | `/care-book/supportive-care` |
| Topic list | `sc-topics` | `/care-book/supportive-care/topics` |
| Topic: pathway, tabs, sections | `sc-topic` | `/care-book/supportive-care/topics/:topic/:section?` |
| By cancer | `sc-by-cancer` | `/care-book/supportive-care/by-cancer/:cancer?` |
| Tools | `sc-tools` | `/care-book/supportive-care/tools` |

Note that ARIA 6.3.0 already shows its topic view at `/care-book/supportive-care`. Pass `base` to mount the module elsewhere, or move ARIA's view ([Integration](INTEGRATION.md#way-b-the-module)).

## 2. Work packages

| # | Work | Done when | Needs |
|---|---|---|---|
| 1 | Decide way A (documents and one drawing into ARIA's present topic view) or way B (the module) | Recorded | [Integration](INTEGRATION.md) |
| 2 | Assign the methotrexate `itemCode` and tab rows in `CAREBOOK` | The index opens the topic in dev | 1 |
| 3 | Load the documents into ARIA's store | Every tab shows the CPR's text | 2 |
| 4 | Add the pathway (A: a flowchart component like `TumorLysisSyndromeFlowChart`; B: comes with the module) | Every box opens its section | 3 |
| 5 | Update the Library PDF and its `PDFUpdatedDate` to CPR 1.6 | The "Updated" badge and the Resources PDF agree | 2 |
| 6 | Acceptance test ([Testing](TESTING.md#acceptance-test-in-aria)) | Signed by a clinician and a pharmacist | 4, 5 |

## 3. Release gates

- [ ] The clinical questions are answered (`#/review`), above all folinic acid with glucarpidase, fluids before anuria is checked, and dialysis (questions 1 to 4)
- [ ] The same for pancreatitis and sepsis: their questions, box by box approval, and every dose checked by a pharmacist (global review of CPR 1.6 is complete for both: confirmed by the director of ARIA, 29 December 2026)
- [ ] A clinician has approved the pathway wording box by box, and `reviewed` is set in `content/METH_SUPP/topic.json`
- [ ] A pharmacist has checked every dose and time on the pages against the CPR
- [ ] The map by cancer is reviewed, or the "by cancer" pages are left out
- [ ] The topic list's "live" flags are confirmed (inferred from published CPRs)
- [ ] Links to ARIA's care tools and topics use ARIA's own navigation

## 4. Known limits

- Three topics are built: methotrexate, pancreatitis, sepsis. ARIA's own graphical topics stay on ARIA's pages. The library keys `PANC_SUPP` and `SEPSIS_SUPP` are assumed: confirm them before release, they are permanent.
- On a phone the pathway is a list of its boxes, with the whole drawing one tap away; the drawings are still dense on a computer.
- Screen readers hear the boxes in drawing order; the Yes and No routes are not spoken as routes. The CPR's Figure 1 picture and the tabs are the alternatives.
- The CPR itself has points to settle; the pages show its words and mark them "Under review".
- Not tested inside ARIA, with its login, stores or translations.

## 5. Please confirm

| Assumption | Where it comes from |
|---|---|
| Topic documents are filtered by `itemCode`; tabs come from `CAREBOOK` `carebook_tabs_val` | Public bundle |
| `displayType` values `PARAGRAPH`, `BULLET`, `ORDEREDLIST`, `TABLE`, `FOOTNOTE`; table rows `TABLEHEADER`, `RECORD` with `tableCol1`... | Public bundle |
| A pathway click emits `<section code>_<label>` and the parent opens that `sidebarCategoryCode` | Public bundle |
| Methotrexate's `itemCode` (not public) | ARIA team |

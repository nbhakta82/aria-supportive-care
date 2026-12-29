# ARIA supportive care pages

**New to working together on this? [Start here](https://nbhakta82.github.io/multiplayer-guide/):** a short video and plain answers. No programming needed.

Working supportive care pages for the [ARIA Guide](https://aria.stjude.org), built from ARIA's Clinical Practice Recommendations (CPRs) so that clinicians can review them and ARIA's developers can take them over. Three topics have a clickable pathway: see [the table](#topics-that-are-ready).

**A prototype for testing. Not for clinical use, and not yet reviewed by clinicians.** Points where the CPR leaves something open are marked "Under review".

- **Open the pages:** https://nbhakta82.github.io/aria-supportive-care/
- **Clinical experts, please answer:** https://nbhakta82.github.io/aria-supportive-care/#/review
- **Clinical experts, please mark what the drawings leave out:** read the list at https://nbhakta82.github.io/aria-supportive-care/#/left-out. To mark it, download the Word table from [the page with the instructions](docs/MISSING-FROM-THE-DRAWINGS.md), mark each line D, T or X, and email the file to Nickhill.
- **One file to download or email:** https://github.com/nbhakta82/aria-supportive-care/releases/latest/download/ARIA-supportive-care.html
- **See who is working on what:** https://github.com/nbhakta82/aria-supportive-care/issues?q=is%3Aopen+label%3Acheck-out

This project and its website are public, like the [disease pages](https://nbhakta82.github.io/aria-diseases/) and [survivorship](https://nbhakta82.github.io/aria-survivorship/). The website follows `main`; the one file is the last release.

## Topics that are ready

| Topic | Stage | Guideline (CPR) | Open it | Questions for experts |
|---|---|---|---|---|
| Methotrexate-related nephrotoxicity | Pathway and text, draft, not reviewed | 1.6, October 2026 | [Open](https://nbhakta82.github.io/aria-supportive-care/#/care-book/supportive-care/topics/methotrexate-related-nephrotoxicity) | 1 to 11 |
| Pancreatitis | Pathway and text, draft, not reviewed | 1.6, September 2026 | [Open](https://nbhakta82.github.io/aria-supportive-care/#/care-book/supportive-care/topics/pancreatitis) | 12 to 29, 45 to 48 |
| Sepsis | Pathway and text, draft, not reviewed | 1.6, June 2026 | [Open](https://nbhakta82.github.io/aria-supportive-care/#/care-book/supportive-care/topics/sepsis) | 30 to 44, 49 to 53 |

On a computer running the project (`npm run dev`), put `http://localhost:5173/` before the part of an address from `#/` on. A test checks this table against the topics.

## What is in it

| Page | What a reader can do |
|---|---|
| Supportive care landing page | Three boxes, as on the survivorship landing page without its care plan box: browse, by cancer, tools |
| Topic list | The topics that are ready stand first. Below them ARIA's 62 topics in ARIA's groups and order, with search. Topics built here open here; topics live on ARIA open ARIA; the rest are grey |
| A topic | Clickable pathway (the graphical format); tabs of text; Resources with references; the published CPR as PDF; "Other topics" leads to every other ready topic. Methotrexate also shows the CPR's own Figure 1 beside the text |
| Supportive care by cancer | What each of the five public disease guidelines (ALL, Hodgkin lymphoma, low-grade glioma, osteosarcoma, unilateral retinoblastoma) says, sorted by where it belongs: [the map](docs/AMG-MAP.md) |
| Tools and resources | ARIA's care tools, methotrexate tools, family pages, the CPR |
| Questions for experts, Who is working | For the review and the team |
| What the drawings leave out (test site only) | For expert review: what a pathway drawing does not say and could harm a child, by topic and kind of warning. A list to read. A strip above each drawing leads to that topic's lines |

## Two page formats

| Review of the CPR | Format | How |
|---|---|---|
| High-income (content) review only | **Text**: tabs and sections, the CPR's words | Two commands from the Word and PDF files ([ADD-A-TOPIC](docs/ADD-A-TOPIC.md)) |
| Global (content and context) review complete | **Graphical**: a clickable pathway on top of the same text | The text page, plus a pathway drawn from `pathway.json` |

Both formats use the same documents, so a topic moves from text to graphical without retyping anything.

## For the ARIA software engineer

**Start with the [engineering handoff](docs/HANDOFF.md).** A front-end module for ARIA's Vue 3 app, and documents in ARIA's own supportive care format. No back end, no new packages, no stored data.

| Read | For |
|---|---|
| [Handoff](docs/HANDOFF.md) | Scope, work packages, release gates, known limits |
| [Integration guide](docs/INTEGRATION.md) | Two ways into dev or production, and every place that touches ARIA |
| [Technical specification](docs/SPECIFICATION.md) | Interface, routes, documents, the pathway format |
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit, and why |
| [Differences from ARIA](docs/DIFFERENCES.md) | Where the pages look or behave differently |
| [Security and privacy](SECURITY.md), [accessibility](docs/ACCESSIBILITY.md), [testing](docs/TESTING.md) | Checklists and results |

## For clinicians, designers and their AI agents

| Read | For |
|---|---|
| [Working together](docs/WORKING-TOGETHER.md) | Comment, change something, approve. You do not need to program |
| [What the drawings leave out](docs/MISSING-FROM-THE-DRAWINGS.md) | **Lines for the team to mark:** what a pathway drawing does not say and could harm a child. Download the Word table there, mark each line and email it to Nickhill. The same list to read is [on the test site](https://nbhakta82.github.io/aria-supportive-care/#/left-out) |
| [Add a topic](docs/ADD-A-TOPIC.md) | **What the topic team sends:** the CPR as PDF and Word, and whether global review is done |
| [Pathway design](docs/PATHWAY-DESIGN.md) | The rules of the graphical format and the choices made for methotrexate |
| [Lessons](docs/LESSONS.md) | What went wrong or nearly did, and what stops it next time |
| [Questions for experts](docs/QUESTIONS.md) | How open points are asked and answered |
| [Compare with ARIA](docs/COMPARE-WITH-ARIA.md) | Page by page against the running ARIA Guide, required for every new topic: [methotrexate](docs/aria-comparison/METH_SUPP.md), [pancreatitis](docs/aria-comparison/PANC_SUPP.md), [sepsis](docs/aria-comparison/SEPSIS_SUPP.md) |
| [Redesign options](docs/UI-PROPOSALS.md) | Options for the director to decide, with clickable mock-ups |
| [Fixed rules](RULES.md), [version control](docs/VERSION-CONTROL.md) | What does not change without Nickhill; releases; going back |
| [AGENTS.md](AGENTS.md) | Rules for AI agents |

## St. Jude Sans (the font)

| What | Where |
|---|---|
| The five files (`sjs-regular`, `-regular-italic`, `-book`, `-medium`, `-bold`, all `.woff2`) | [`public/fonts/`](public/fonts) |
| How they are loaded: family `St. Jude Sans`, weights 400, 400 italic, 600 (book), 700 (medium), 800 (bold) | the `@font-face` lines in [`src/host/aria-theme.css`](src/host/aria-theme.css) |
| Terms | [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES.md): © MCKL, licensed to St. Jude, **no reuse under this repository**; included on the ARIA director's approval |

Do not copy the files to a public repository or website unless St. Jude's brand team has agreed. Inside ARIA the pages use ARIA's own copy. The files are web fonts: they do not install as a Mac font for Word or PowerPoint.

## What is where

| Folder | What is in it |
|---|---|
| `content/<TOPIC>/` | A topic: its recipe (`topic.json`), pathway (`pathway.json`), and the documents the programs write |
| `content/carebook/` | The topic list, the map by cancer, the tools page |
| `sources/<TOPIC>/` | The CPR as PDF (the Word file is kept privately), its words as read, differences, second reading |
| `pipeline/`, `scripts/` | From CPR to documents and drawings, with the checks |
| `src/supportive/` | The module that goes into ARIA |
| `src/host/` | An imitation of ARIA around it, for review only |

```sh
npm ci && npm run dev             # look at it while changing it
npm run check                     # content, tests, both builds
npm run preview:file && npm run e2e   # the one-file site, followed in a real browser
python3 -m unittest discover -s tests_tools
```

Related projects: [ARIA disease pages](https://github.com/nbhakta82/aria-diseases) (leukemia) and [survivorship](https://github.com/nbhakta82/aria-survivorship). This project follows their design rules.

Never put patient information or passwords here. No license has been chosen yet: ask before you reuse this elsewhere.

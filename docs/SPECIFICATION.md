# Technical specification

Version 0.2.1. The code is the authority; `tests/instructions.test.js` checks names, links and files on the documents.

## 1. Runtime

| | |
|---|---|
| Language | JavaScript (ES modules), Vue 3 single-file components |
| Supplied by ARIA | `vue` 3.5.47, `vue-router` 4.5.0, `bootstrap` 5.3.3 (CSS), Font Awesome 5 |
| Added | None |
| Build | Vite 7; `npm run build:lib` for the module |
| Pipeline | Python 3.9 or later with `python-docx` and `PyMuPDF` (`pipeline/requirements.txt`), Node 22 |

## 2. Public interface

`src/supportive/index.js` exports `createSupportiveCare(options) => { routes, context, install(app) }`, `TOPICS` and `BASE`.

| Option | Meaning |
|---|---|
| `load(key)` | Returns `{ documents, pathway }`, may be a Promise |
| `links` | `aria(item)`, `cpr(topic)`, `amg(disease)`, `tool(tool)`: an address or null |
| `review(number)` | Address of a question for experts; omit in production |
| `preview` | True on a test site |
| `base` | Where the routes live, default `/care-book/supportive-care` |

## 3. Routes

`sc-landing`, `sc-topics`, `sc-topic` (`/topics/:topic/:section?`), `sc-by-cancer` (`/by-cancer/:cancer?`), `sc-tools`, all under `base`. `:section` is a section code in lower case. An unknown topic or section says so; it never shows another one. A topic with a pathway opens on it; a text topic opens on its first tab.

## 4. Topic recipe: `content/<TOPIC>/topic.json`

| Key | Holds |
|---|---|
| `key`, `slug`, `name`, `itemCode` | ARIA's library key, the address part, the Care Book name, ARIA's code (null until assigned) |
| `stage` | `text` or `pathway`; `pathway` needs `review.level` `global` |
| `review`, `reviewed`, `reviewedBy` | State of the CPR; whether experts approved the pages |
| `tabs` | `code` (ARIA's `SUPP2`, `SUPP3`, ...), `label`, `sections` of `code`, `label`, `from` (CPR heading paths; a trailing `/` means only the words before the first subheading) |
| `about` | CPR front matter for the "About this guidance" window |
| `leftOut` | CPR parts on no page, with a reason |
| `start` | The section a phone or tablet reader can go to at once from the pathway (`section`, `label`) |
| `sectionLinks` | Words of the CPR that name another part of the topic, each with its section code: shown as a link to it (the words stay) |
| `related` | Topics the CPR refers to (`key`, `why` with the page): first under "Other topics" |
| `showCitations` | True keeps reference numbers in the web text; ARIA shows them only in the CPR |

The build stops if a part of the CPR is used twice or nowhere.

## 5. Pathway: `content/<TOPIC>/pathway.json`

Written by `pipeline/layout.py` from `pathway-plan.json`, whose format stands at the head of that program; methotrexate's is written by hand.

`width`, `height`, `nodes`, `edges`; the meaning of each kind and field is written in the file itself (`meta.howToRead`). `scripts/pathway.mjs` draws `pathway.svg` in the style of ARIA's four pathways. Its checks: unique ids, boxes apart, straight lines that do not cross boxes, Yes and No labels on their lines. `scripts/check-content.mjs` also checks that every number stands in the CPR, that quoted source words are in the CPR, and that every clickable box opens a section. The browser test measures that each line of text fits its box.

## 6. Documents

ARIA's supportive care documents, listed in the [integration guide](INTEGRATION.md#the-documents). A text row: `sNo`, `displayType`, `description` (Markdown-like: `**bold**`, `^superscript^`, and links in Markdown's square-then-round brackets), `bulletHierarchy`, `tableDetails`.

## 7. Sizes (gzipped)

Test site start about 87 kB of script; a topic's documents and view about 20 kB; the pathway about 9 kB. The CPR's figure picture (about 100 kB) is loaded with the topic.

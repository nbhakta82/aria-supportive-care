# Architecture

```mermaid
flowchart LR
  CPR["CPR<br/>Word + PDF"] -->|read_cpr.py<br/>checked against the PDF| Words["cpr.json"]
  Recipe["topic.json"] --> Build["build.py"]
  Words --> Build
  Build --> Docs["ARIA documents"]
  Plan["pathway-plan.json"] -->|layout.py<br/>sizes boxes to their text| Path["pathway.json"]
  Path -->|pathway.mjs| SVG["pathway.svg"]
  AMG["amg-map.json"] -->|amg_map.py| Cancer["by-cancer.json"]
  Docs --> Module["src/supportive"]
  SVG --> Module
  Cancer --> Module
  Module --> ARIA["ARIA"]
  Module --> Host["src/host: preview"]
```

| Choice | Why |
|---|---|
| Words are copied by program from the CPR, never typed | No transcription errors; a new CPR version shows exactly what changed |
| The PDF is compared with the Word file | What was published may differ from the file it was made from |
| Every part of the CPR must be on one page | Nothing is silently dropped |
| Text and graphical formats share the documents | A topic moves to graphical after global review without rewriting |
| Boxes are measured and placed by a program from a plan in words | No loose or cramped boxes; a changed sentence moves everything below it |
| Every list of topics comes from one place (`TOPICS` in `content.js`) | A new topic appears in all of them, in the tests and in the browser check |
| The pathway is data, drawn by script | It can be changed, checked and compared, unlike a drawing made by hand |
| Documents in ARIA's own format | ARIA can use them without the module |
| Public repository and website, plus a one-file preview | By the director's decision: reviewers open a link without an account; the one file can be emailed |

## Parts of the module

| Folder | Job |
|---|---|
| `content.js` | What the pages read: documents, recipes, drawings, map |
| `engine/topic.js` | ARIA's documents into tabs and sections |
| `engine/text.js` | ARIA's marks into safe HTML |
| `components/` | Text rows and tables, the pathway, windows, breadcrumbs, the adapted symbol |
| `views/` | Landing, topic list, topic, by cancer, tools |

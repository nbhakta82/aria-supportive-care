# Changes

## Not yet released

- The CPR Word files are no longer published. The comparison of the Word file with the PDF runs where the file is kept, not on GitHub.
- New topics: ask before anything becomes public; warnings are counted before drawing; every fault becomes a patient case; the content check finds a box that no arrow leads into; `pipeline/gaps.py` writes the expert's list.
- What a reader is told differently: nothing.

## 0.2.1, December 2026

- **The pages have a website:** https://nbhakta82.github.io/aria-supportive-care/, built from `main` as the other ARIA prototypes are. The project is public, by the director's decision.
- **Patient cases.** Each pathway now has cases and warnings written from its guideline (`sources/<KEY>/cases.json`), and the content check walks every case through the drawing. It counts what the drawings do not say: many items, rated by AI helpers, none yet checked by a clinician.
- **Drawing and second-reader rules** from the pancreatitis and sepsis test: warnings on the child's route, every "No" leads somewhere, one condition per box, up to about 700 words for a large guideline.
- New drawings keep 2% spare width in their boxes.
- What a reader is told differently: the pancreatitis pathway now says, on the acute route, to hold asparaginase in a child without symptoms (Grade 2) and to find the grade before any further dose in a child with symptoms. The sepsis pathway now leads from "start all that apply" to Source Control.

## 0.2.0, December 2026

- **Two new topics with pathway and text: pancreatitis (CPR 1.6, September 2026) and sepsis (CPR 1.6, June 2026).** Drafts, not reviewed by a clinician. 42 new questions for experts.
- What a reader is told differently: until now these two topics had no page here. Everything on them is new and comes from the two guidelines.
- **Pathways on a phone** are a readable list of the boxes, each saying which answer it falls under; the whole drawing is one tap away. The text under a card opens it too, coming back returns to the box, and the section marks the words the box rests on.
- **Finding the way with many topics:** ready topics stand first and marked, "Other topics" on every topic page, questions for experts grouped by topic, a table of topics in the README.
- The CPR reader knows two more Word templates, keeps every bullet level, and takes the "adapted" symbol from where the PDF prints it.
- Boxes of new pathways are measured and placed by a program (`pipeline/layout.py`).
- Tests and the browser click-through find every topic by themselves.

## 0.1.4, December 2026

- Headings: the landing banner's title has the weight of the survivorship one; a topic's title shrinks on phones as ARIA's does; the heading of a section is smaller than the topic's title above it. Nothing changes in the content.

## 0.1.3, December 2026

- The pages are in St. Jude Sans, the St. Jude brand font, on the approval of the ARIA director.
- **Heading sizes as in ARIA, and as in the survivorship tool:** page titles and section headings take ARIA's own size (section headings 1.5rem instead of 1.4rem on wide screens; both smaller on tablets and phones). Group titles in the topic list are 1rem, as in ARIA.

## 0.1.2, December 2026

- **Every box in the methotrexate pathway is sized to its text.** A check now fails on a loose or cramped box.
- **Three items from the team's draft added:** the "No" answer to the opening question, lower glucarpidase doses where supply is limited, and ARIA's Fluid Calculations Care Tool.
- What a reader is told differently: patients not receiving high-dose methotrexate are sent to other pathways (draft wording, not the CPR's); where glucarpidase is scarce, that lower doses (as low as 10 units/kg) have been used.
## 0.1.1, December 2026

- **Looks more like ARIA's four pathways:** the drawing stands straight on the grey (no white card); no bullets; a box keeps its shadow under the mouse; no pop-up hints; only titled cards are clickable; ARIA's tab arrow, tab icons, button styles and title size; white text card.
- **About half the words** in the methotrexate pathway (947 to about 510). The detail that left the drawing is in the tabs. The CPR's flowchart outcomes are now titled cards.
- On a phone the whole drawing is scaled to the screen, as on ARIA.
- A named link whose words are its own address showed as raw text. Fixed.
- The number check now also reads the panels under the cards.
- What a reader is told differently: no new recommendations. The same ones, shorter. The fluid card without MTX levels now also says "Under review: check urine output first".

## 0.1.0, December 2026 (first draft for review)

Nothing here is on ARIA yet and nothing is reviewed by a clinician.

- Methotrexate-related nephrotoxicity from CPR 1.6 in the graphical format: clickable pathway of 35 boxes, tabs and sections, the CPR's Figure 1, references, the CPR as PDF.
- Compared with the live ARIA page (CPR 1.0 as text), readers would be told new things that are in CPR 1.6, above all: folinic acid continues with glucarpidase (the older published version said to wait 2 hours); the 36 hour delayed-clearance threshold is "20-30"; options without methotrexate levels.
- Supportive care landing page, topic list, map by cancer against five disease guidelines, tools page, 11 questions for experts, redesign options with two mock-ups.

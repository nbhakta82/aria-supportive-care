# Add or update a topic

## What does the topic team send?

**The CPR as published PDF and as the Word file it was made from, and whether global review is complete.** Nothing else. Citations may still be EndNote placeholders.

**The Word file is never published.** Git ignores `sources/<KEY>/cpr.docx`. Keep the original in a private place, and a copy at that path in the main project folder: the program reads it there, and the test that reads the CPR again runs only where it is.

| Review | Page format |
|---|---|
| Content (high-income) review only | Text |
| Content and context (global) review complete | Graphical: text plus pathway |

## A new topic, as text

1. Check out `topic/<KEY>` (`python3 tools/work.py start topic/MUC_SUPP "add mucositis" --agent "..."`). The key is ARIA's library key, such as `MUC_SUPP`.
2. Install the two Python packages once: `pip install -r pipeline/requirements.txt`.
3. `python3 pipeline/new_topic.py <KEY> <slug> "<Care Book name>" CPR.docx CPR.pdf --review global` (or `high-income`).
   The recipe it writes is a start: give sections short codes that can stay forever (letters and digits), and split long chapters so that a pathway card opens exactly its text. `"related"` names topics the CPR refers to; they come first under "Other topics".
4. If it stops at citations, say in `sources/<KEY>/citations.json` which reference each record number is, after checking the PDF. If it stops because a passage is not in the PDF, look it up on the page; explain it in `sources/<KEY>/pdf-differences.json` or get the files made the same. The "adapted" symbol is taken from where the PDF prints it, because in Word it floats. If lists come out as plain paragraphs, the Word file uses a style the reader does not know: add it to `BULLETS` or `HEADINGS` in `pipeline/read_cpr.py`.
5. `python3 pipeline/build.py <KEY>`. Read the lines it prints, open the preview, and correct the recipe (`content/<KEY>/topic.json`) until every part is where ARIA would put it.
6. Write the open points into `src/host/review-form.json` (each with its `topic`; numbers run on through all topics) and `content/<KEY>/review.json`. Add the topic's row to the table in the README.
7. Compare with ARIA ([COMPARE-WITH-ARIA.md](COMPARE-WITH-ARIA.md)), then `npm run check`, save and finish.

## A pathway, after global review

1. In `topic.json` set `"stage": "pathway"` and `"review": {"level": "global", ...}`.
2. **Patient cases first.** A helper that has not seen any drawing reads only the CPR and writes about 8 to 16 short cases (both sides of every decision, the child who does not meet a criterion but still needs an action, a missing resource) with what the team must read for each, and a list of every warning: stop or hold, never give, dose or time limit, when to escalate.
3. Write `content/<KEY>/pathway-plan.json` ([design rules](PATHWAY-DESIGN.md)): what each box says and roughly where it stands. `python3 pipeline/layout.py <KEY>` measures the words, sizes the boxes and writes `pathway.json`. Pancreatitis and sepsis are examples. (Methotrexate was placed by hand and has no plan.) Every box names its CPR page and quotes it. Every id is `NODE_<SECTION>_<label>`.
4. Write `sources/<KEY>/cases.json` (the three topics are examples): for each case the answer to each question, and for each thing to read the box and its words. A block that stands apart (recurrent disease, ongoing care) is entered with `start` at its first box. What the drawing does not say gets `not_drawn` with the reason and `"harm": "high"` or `"low"`. The check finds the words; the second reader judges whether they say the point with its conditions, and whether the harm is rated rightly. **No `high` may remain in a new drawing** without the director's yes. `npm run check:content` counts them; the three present drawings still have many, for the director to decide.
5. `npm run pathway`, then `npm run check:content` (it walks each case through the drawing), then `npm run preview:file && npm run e2e`.
6. **A second reading** (rule R8): a person or an AI model from another company checks every box and arrow against the CPR, and also answers: what is missing that a child on each route needs; does each heading fit every line under it; does every "No" lead to the safety information or say where it is? Record it in `sources/<KEY>/second-reading.md`.
7. A visual check of screenshots, by a helper, never in the main conversation.

The tests and the browser journey find every topic by themselves; nothing has to be added for a new one.

## A new CPR version

Replace `sources/<KEY>/cpr.docx` (kept out of Git, see above) and `cpr.pdf`, run `python3 pipeline/read_cpr.py <KEY>` and `python3 pipeline/build.py <KEY>`, then `node scripts/clinical-effect.mjs --base origin/main`. **Read every line and ask: does the new CPR say this?** Then check the pathway against the new CPR, box by box, and save with `--effect`. Never rename an id.

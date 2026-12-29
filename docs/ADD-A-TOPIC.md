# Add or update a topic

## What does the topic team send?

**The CPR as published PDF and as the Word file it was made from, and whether global review is complete.** Nothing else. Citations may still be EndNote placeholders.

**The Word file is never published.** Git ignores `sources/<KEY>/cpr.docx`. Keep the original in a private place, and a copy at that path in the main project folder: the program reads it there, and the test that reads the CPR again runs only where it is.

**Before the first save of a new topic, ask the director.** Everything saved here is public at once, also on a branch. Say what would become public (the CPR PDF, the text, the drawing, the questions, and the list of what the drawing leaves out), whether the PDF or the Word file carries a confidential mark, and wait for a yes. If ARIA's code has no library key for the topic, say so and ask before making one up: it is permanent (R6).

| Review | Page format |
|---|---|
| Content (high-income) review only | Text |
| Content and context (global) review complete | Graphical: text plus pathway |

## A new topic, as text

1. Check out `topic/<KEY>` (`python3 tools/work.py start topic/MUC_SUPP "add mucositis" --new --agent "..."`). The key is ARIA's library key, such as `MUC_SUPP`.
2. Install the Python packages once: `pip install -r pipeline/requirements.txt`.
3. `python3 pipeline/new_topic.py <KEY> <slug> "<Care Book name>" CPR.docx CPR.pdf --review global` (or `high-income`).
   The recipe it writes is a start: give sections short codes that can stay forever (letters and digits), and split long chapters so that a pathway card opens exactly its text. `"related"` names topics the CPR refers to; they come first under "Other topics".
4. If it stops at citations, say in `sources/<KEY>/citations.json` which reference each record number is, after checking the PDF. If it stops because a passage is not in the PDF, look it up on the page; explain it in `sources/<KEY>/pdf-differences.json` or get the files made the same. Then run step 3 again: the recipe is written only when the CPR reads through. The "adapted" symbol is taken from where the PDF prints it, because in Word it floats. If lists come out as plain paragraphs, the Word file uses a style the reader does not know: add it to `BULLETS` or `HEADINGS` in `pipeline/read_cpr.py`.
5. `python3 pipeline/build.py <KEY>`. Read the lines it prints, open the preview, and correct the recipe (`content/<KEY>/topic.json`) until every part is where ARIA would put it.
6. Write the open points into `src/host/review-form.json` (each with its `topic`; numbers run on through all topics) and `content/<KEY>/review.json`. Add the topic's row to the table in the README.
7. Compare with ARIA ([COMPARE-WITH-ARIA.md](COMPARE-WITH-ARIA.md)), then `npm run check`, save and `finish` (not `publish`): a new source is shown to the director first, and goes live only with his yes that it may be public.

## A pathway, after global review

1. In `topic.json` set `"stage": "pathway"` and `"review": {"level": "global", ...}`.
2. **Patient cases first.** A helper that has not seen any drawing reads only the CPR and writes about 8 to 16 short cases with what the team must read for each, and a list of every warning: stop or hold, never give, dose or time limit, when to escalate. The cases take both sides of every decision; the child who does not meet a criterion but still needs an action; the child who meets one by a single kind of finding (no symptoms, only a laboratory or imaging result); each grade of a drug's toxicity; and a missing resource.
3. **Count before drawing.** Estimate the whole drawing: its questions, its actions and every warning. If it cannot fit in about 700 words, tell the director now, and ask which warnings must be drawn, whether to make a second drawing, and what may stay in the text. Never decide this while drawing, or drop a warning without saying so.
4. Write `content/<KEY>/pathway-plan.json` ([design rules](PATHWAY-DESIGN.md)): what each box says and roughly where it stands. `python3 pipeline/layout.py <KEY>` measures the words, sizes the boxes and writes `pathway.json`. Pancreatitis and sepsis are examples. (Methotrexate was placed by hand and has no plan.) Every box names its CPR page and quotes it. Every id is `NODE_<SECTION>_<label>`. A figure whose words exist only in a picture is named in the text and becomes a question (permission, or the words from the topic team).
5. Another helper than the one who drew writes `sources/<KEY>/cases.json` (the three topics are examples): for each case the answer to each question, and for each thing to read the box and its words. Name in `apart` the first box of every block that stands apart (recurrent disease, ongoing care); a case enters such a block with `start`. What the drawing does not say gets `not_drawn` with the reason and `"harm": "high"` or `"low"`. The check finds the words and any box that no arrow leads into; the second reader judges whether the words say the point with its conditions, and whether the harm is rated rightly. **No `high` may remain in a new drawing** without the director's yes. `npm run check:content` counts them; the three present drawings still have many, for the director to decide.
6. `npm run pathway`, then `npm run check:content` (it walks each case through the drawing), then `npm run preview:file && npm run e2e`.
7. **A second reading** (rule R8): a person or an AI model from another company checks every box and arrow against the CPR, and also answers: what is missing that a child on each route needs; does each heading fit every line under it; does every "No" lead to the safety information or say where it is? Record it in `sources/<KEY>/second-reading.md`.
8. **Every fault becomes a case before it is fixed.** Whoever finds it (a reader, an expert, a test), add the child to `cases.json` with the box and the words it should say, so that the check fails; then fix the drawing. Reading the changed box again is not enough: walk the cases. A fault that no words in a box can express (a heading that is wrong for one of its lines) is recorded in `second-reading.md`. Also note in [Lessons](LESSONS.md) what let the fault through and what stops it next time. A changed `cases.json` also means publishing the list again (step 10).
9. A visual check of screenshots, by a helper, never in the main conversation.
10. **Give the experts what the drawing leaves out.** The team's copy is part of the project: [MISSING-FROM-THE-DRAWINGS.md](MISSING-FROM-THE-DRAWINGS.md), a page and a Word table to mark, of the omissions rated harmful, for every topic with a `cases.json`. The test site shows the same lines, to read, at [#/left-out](https://nbhakta82.github.io/aria-supportive-care/#/left-out) (from `src/host/left-out.json`), grouped by the kind of warning (`type` of a line: `never`, `stop`, `escalate`, `time`, `dose` or `other`). A line that says "this child" is shown with its made-up case, so write those words only in a case's `must`, not in `warnings`. **After any change of a `cases.json`, or a new CPR version, run `python3 pipeline/gaps.py --publish`** and save the files it changes (page, Word table, `left-out.json`); a test fails if it was forgotten. Never edit them by hand, and never put a marked table back into the project, which is public. A private copy for some topics is still made with `python3 pipeline/gaps.py <KEY> --out <a folder outside the project>`; with `--all` it adds those rated harmless, so the expert can challenge the ratings.

The tests and the browser journey find every topic by themselves; nothing has to be added for a new one.

## A new CPR version

Replace `sources/<KEY>/cpr.docx` (kept out of Git, see above) and `cpr.pdf`, run `python3 pipeline/read_cpr.py <KEY>` and `python3 pipeline/build.py <KEY>`, then `node scripts/clinical-effect.mjs --base origin/main`. **Read every line and ask: does the new CPR say this?** Then, **for a topic with a pathway**: check it against the new CPR, box by box; have the patient cases and warnings written again from the new CPR (pathway step 2) and walk them; repeat the second reading and give the expert the new list (steps 5 to 10). Ask the director first if something new becomes public.

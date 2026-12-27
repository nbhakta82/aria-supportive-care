# Add or update a topic

## What does the topic team send?

**The CPR as published PDF and as the Word file it was made from, and whether global review is complete.** Nothing else. Citations may still be EndNote placeholders.

| Review | Page format |
|---|---|
| Content (high-income) review only | Text |
| Content and context (global) review complete | Graphical: text plus pathway |

## A new topic, as text

1. Check out `topic/<KEY>` (`python3 tools/work.py start topic/MUC_SUPP "add mucositis" --agent "..."`). The key is ARIA's library key, such as `MUC_SUPP`.
2. Install the two Python packages once: `pip install -r pipeline/requirements.txt`.
3. `python3 pipeline/new_topic.py <KEY> <slug> "<Care Book name>" CPR.docx CPR.pdf --review global` (or `high-income`).
4. If it stops at citations, say in `sources/<KEY>/citations.json` which reference each record number is, after checking the PDF. If it stops because a passage is not in the PDF, look it up on the page; explain it in `sources/<KEY>/pdf-differences.json` or get the files made the same.
5. `python3 pipeline/build.py <KEY>`. Read the lines it prints, open the preview, and correct the recipe (`content/<KEY>/topic.json`) until every part is where ARIA would put it.
6. Write the open points into `src/host/review-form.json` and `content/<KEY>/review.json`.
7. Compare with ARIA ([COMPARE-WITH-ARIA.md](COMPARE-WITH-ARIA.md)), then `npm run check`, save and finish.

## A pathway, after global review

1. In `topic.json` set `"stage": "pathway"` and `"review": {"level": "global", ...}`.
2. Write `content/<KEY>/pathway.json` ([design rules](PATHWAY-DESIGN.md)). Start from methotrexate's. Every box names its CPR page and quotes it. Every id is `NODE_<SECTION>_<label>`.
3. `npm run pathway`, then `npm run check:content`, then `npm run preview:file && npm run e2e`.
4. **A second reading** (rule R8): a person or an AI model from another company checks every box and arrow against the CPR. Record it in `sources/<KEY>/second-reading.md`.
5. A visual check of screenshots, by a helper, never in the main conversation.

## A new CPR version

Replace `sources/<KEY>/cpr.docx` and `cpr.pdf`, run `python3 pipeline/read_cpr.py <KEY>` and `python3 pipeline/build.py <KEY>`, then `node scripts/clinical-effect.mjs --base origin/main`. **Read every line and ask: does the new CPR say this?** Then check the pathway against the new CPR, box by box, and save with `--effect`. Never rename an id.

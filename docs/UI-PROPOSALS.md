# Redesign options for the supportive care pages

For the director to decide. **Nothing here is built into the pages until its status is "Approved".** They follow the proposals made to the survivorship team. Open the mock-ups by double-clicking the files in `docs/proposals/` (rebuild them with `node scripts/proposals.mjs`).

| # | Option | Why | Status | Mock-up | Effort |
|---|---|---|---|---|---|
| 1 | **Your resources first:** say whether methotrexate levels, glucarpidase and dialysis are available; branches that do not apply fade | Most readers have one branch; this is ARIA's "adapted" idea made visible | Waiting for a decision | [Open](proposals/1-your-resources.html) | Small |
| 2 | **One question at a time on a phone:** the pathway as steps with Yes and No, and a Back button | The drawing is unreadable at phone width, for every ARIA pathway | Waiting for a decision | [Open](proposals/2-phone-steps.html) | Small to medium |
| 3 | **A text version of each pathway,** generated from the same data | Screen reader users and printing | Waiting for a decision | None | Small |
| 4 | **"Is this level high?"** Choose dose, infusion length and hours since the start; see the CPR's thresholds from Tables 2 and 3 | The tables are the hardest part to read at night | Waiting for a decision; needs a pharmacist's sign-off, as it computes | None | Medium |
| 5 | **One search box** on the landing page that finds topics and words inside them | 62 topics | Waiting for a decision | None | Small |
| 6 | **A printable bedside sheet** of the pathway and the thresholds, one page | Wards use paper | Waiting for a decision | None | Small |
| 7 | **What changed** between CPR versions, shown on the topic | Readers know the old rule (for example folinic acid with glucarpidase) | Waiting for a decision | None | Small |
| 8 | **The disease guideline links back:** each AMG supportive care paragraph links to its topic, keeping only disease-specific advice there | The map shows general advice repeated in all five guidelines | Waiting for a decision | [The map](AMG-MAP.md) | Editorial work |

Recommendation: 1 and 2 first (they help the bedside reader most and add no new clinical logic), then 3 and 7.

## To build one

> Follow AGENTS.md in the aria-supportive-care project. Build option ___ from docs/UI-PROPOSALS.md. Check that it is approved, check the area out in my name, build it with ARIA's own parts, change no clinical text, and show it to me before you save.

# Fixed rules

These rules hold for everybody who changes these supportive care pages: people, AI agents, and the project lead's own agent. They let many people work at the same time without the project drifting away from its sources.

**They are checked on every change. A change that breaks one waits until Nickhill overrides that rule for that change.** GitHub enforces the checks: nothing reaches `main` with a red one.

One exception, decided by Nickhill on 29 December 2026: he may commit straight to `main` on GitHub, for his own edits. No check stops such a commit; the checks run afterwards and show what broke. AI agents never do this, although some work through his account. Force-pushing and deleting `main` stay blocked for everybody.

## The rules

### R1. The sources come first, in this order

| | For | Source |
|---|---|---|
| 1 | Every clinical statement | The ARIA Guide Clinical Practice Recommendations (CPR) of the topic, newest version approved for the pages: text, tables and figures |
| 2 | What each disease guideline says (pages "by cancer" only) | The published ARIA adapted management guideline (AMG), with page and short quote |
| 3 | The list of topics, their names and order, tab names, behavior of controls | The live ARIA Guide |
| 4 | Look | The live ARIA Guide, then the team's Clinical Pathway Builder template |

If a CPR contradicts itself, nothing is chosen silently: it becomes a question for the experts and the page says "Under review". Drafts, mock-ups and one person's opinion are ideas, not sources.

**A pathway only after global review.** A topic whose CPR has had high-income review only is shown as text (`"stage": "text"`). The clickable pathway is added after global review (`"stage": "pathway"`); the build refuses it otherwise.

### R2. Nothing without its source

The words of a topic are copied from the CPR by a program, never typed. Every pathway box that states a number names its page and quotes the CPR; the check refuses a number that the CPR does not contain. What the CPR does not say is not filled in.

### R3. Only the named experts approve content

Clinical content, the questions for experts, the programs that write them and the safeguards need the approval of Nickhill, or of a publisher he trusts (`.github/CODEOWNERS`; the trusted list is in `.github/team.json`). `"reviewed": true` stands only beside a record of who reviewed it, in which role and when. Everything else publishes once the checks pass.

### R4. The look is fixed

The look is that of the ARIA Guide: only the colors in `.github/aria-look.json`, only its text sizes and weights (`tests/design.test.js`). New pages reuse the parts that exist. Every difference on purpose stands in `docs/DIFFERENCES.md` with its reason.

### R5. Tests and checks are never weakened

No test is removed, loosened or switched off to make a change pass.

### R6. Identifiers are permanent

An `id` of a pathway box or a question, a section code and a topic key are never renamed, reused or removed once released. Links refer to them.

### R7. No patient data, no passwords; what becomes public is the director's decision

Nothing about a real person, in files, comments or screenshots. The project and its website are public, with the drafts and the CPR PDFs, by the director's decision of 27 December 2026. The CPR Word files are not published. No other confidential document or unpublished source is added without Nickhill's word.

### R8. Two readers for everything clinical

- The CPR is read by a program that stops at anything it does not understand, and every passage is compared with the published PDF. A difference is looked up and explained in `sources/<TOPIC>/pdf-differences.json`.
- Every pathway is checked a second time, box by box and arrow by arrow, by a reader who did not draw it: a person, or an AI model from another company than the one that drew it. What was found and done stands in `sources/<TOPIC>/second-reading.md`.
- A fault found this way becomes a test or a question, so that it cannot come back unnoticed.

### R9. The safeguards protect themselves

This page, the checks, the list of approvers and the list of who may override are themselves fixed. At every save the instructions that the change could make wrong are read, and updated or said to be still right.

### R10. Say what changes for readers

A change of content says in words what a reader or patient would now be told differently, and for whom.

(The numbers are those of the ARIA disease pages and the survivorship tool.)

## How to override a rule

Only Nickhill can. It is meant to be rare.

1. **Before the work starts**, his assistant says which rule the request would break and why it exists, and asks once. A colleague's assistant says it needs Nickhill.
2. A yes is written as a **new comment on that pull request**, on a line of its own: `OVERRIDE R4: reason in a few words`, with the words of the yes. One line for each rule.
3. The check runs again by itself and records who overrode what, and why.

For a change of look (R4) by a colleague, Nickhill's **Approve** is enough: no line is needed.

An override counts for that pull request only, and only for the version that was there when it was written. **AI agents never write an override by themselves,** also not the lead's agent. They show the rule, the reason and the consequence, and write the comment only after the lead has said yes to that override in their own words.

To change a rule itself, change this page and `.github/rules.json` in a pull request of its own, with `OVERRIDE R9: ...`.

## What a computer checks, and what people check

| Rule | Checked by |
|---|---|
| R1, R2 | `scripts/check-content.mjs`, `pipeline/read_cpr.py`, `pipeline/build.py`, `pipeline/amg_map.py`, and people when they approve |
| R8 | `pipeline/read_cpr.py` (Word against PDF); the second reading of a pathway is a record people check |
| R3 to R7 | `tools/rules.py` with `.github/rules.json`, and `.github/CODEOWNERS`. It sees file names and formats, not what a text says |
| R9, R10 | `tools/rules.py`, `tools/instructions.py`, `scripts/clinical-effect.mjs` |

No check can tell whether a sentence is true. The checks stop accidents, not somebody who sets out to get round them: invite only people you trust.

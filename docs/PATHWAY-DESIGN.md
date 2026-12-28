# The graphical format: rules and the choices for methotrexate

**Status: drafts by AI agents. Methotrexate: a draft by AI agents (first design: Claude Fable 5.2; checked by GPT 6.2 Sol). Not reviewed by a clinician.** No design was provided for methotrexate on purpose: it was worked out from the new CPR, the four live pathways and their CPRs, and the team's Clinical Pathway Builder template.

## Rules, from ARIA's four pathways and the builder template

| Part | Meaning |
|---|---|
| Card with a lilac strip | A section: clickable, opens its tab and part |
| White diamond, purple outline | A question; every outcome labelled Yes or No |
| A grey-white panel under a card | Plain text of that part; not clickable, as on ARIA |
| Grey box, dashed leader | A note: not clickable |
| Red outline with alert mark | What to do when a resource is missing |
| Blue card | An ARIA care tool; opens in a new window |
| Box size | Fitted to its text, with about ARIA's space under it; cards in one row share a height. The browser check fails on a loose or cramped box |
| Order | Topic and entry question, prevention, monitoring, management; time runs downwards |
| Words | As few as ARIA's (its four pathways have about 290 to 510 words): short lines, **no bullets**, every number with its unit, conditions beside the action they govern. A large guideline may go up to about 700 words in one drawing when the extra words are warnings (director, 27 December 2026). Detail belongs in the section a box opens |
| Warnings | On the drawing itself, on the route of the child it concerns: stop or hold, never give, dose and time limits, when to escalate (director, 27 December 2026). If they cannot all fit, the director is asked before drawing |
| Arrows | An arrow or line leads into every box, unless it heads a block that stands apart on purpose, named in `cases.json` (`apart`) |
| Every "No" | Leads to what that child still needs, or says where it is |
| One box, one condition | A heading is true of every line under it; a second condition gets its own box, above all in red boxes |
| Width | 1222 units, as ARIA's four; scaled into the page, straight on the grey, with no card around it |
| Hover | Only the hand pointer; the card's shadow does not change |

The builder asks for at most six tabs; this topic has five and Resources.

## Choices for methotrexate

- The three phases of prevention run left to right and carry the few numbers a bedside reader needs; the rest is in the tabs.
- Figure 1 of the CPR is the backbone of the management part, box by box, in its own order. Its outcomes are titled cards with a short panel below, as ARIA's cards are.
- Added to Figure 1 from the CPR's text, where the figure alone could mislead: folinic acid with glucarpidase, dose, latest time and repeat limit; monitoring for more than 48 hours afterwards; a nephrologist decides about dialysis; "from baseline"; a "No" does not rule out kidney injury.
- Not changed although questioned: fluids are increased before anuria is asked (Figure 1's order, question 2); "more than 2 SD higher" (question 5); peritoneal dialysis (question 3).
- The entry question is not CPR wording. Its "No" answer is the team draft's: "Treat patient according to other appropriate management pathway(s)."
- **The team's 14 December draft slides:** the AI model that drew the first version opened them before drawing. Clinical statements were taken from the CPR, not from the draft, and the draft's errors (on the questions page) were not carried over; the opening question and part of the layout follow the draft. Added from it on the director's instruction: the "No" branch, the box on lower glucarpidase doses where supply is limited (in the CPR's words), and the Fluid Calculations Care Tool box.

## Choices for pancreatitis and sepsis

Each was designed by a fresh helper that saw only its CPR, these rules and the methotrexate example, then changed after a second reading and two looks. Neither CPR has a flowchart, so the order of the boxes is ours; what is not the CPR's wording says so in its source.

- **Care that happens together** hangs from a grey junction ("At suspicion: start all that apply, together") by plain lines. An arrow means "then".
- **A block that is not a step of the flow stands apart:** reintroduction of asparaginase, recurrent and chronic pancreatitis, ongoing management of sepsis.
- **Pancreatitis:** is it (2 of 3), is there hemodynamic compromise, what goes on together, is there necrosis. "Mild" and "severe" are used and not defined, as in the CPR.
- **Sepsis:** the left lane is infection, the right lane circulation. The two resource settings for fluids stand side by side, the one without an ICU in red.
- **A list of "do not routinely" from many sections was taken out again:** shortened, it lost the conditions that make it safe.
- Words: 711 and 690, abbreviations included, by `pipeline/layout.py`, which counts methotrexate as 533.

## Changing it

Pancreatitis and sepsis: edit `pathway-plan.json`, run `python3 pipeline/layout.py <KEY>`, then as below. Methotrexate: edit `content/METH_SUPP/pathway.json`, then `npm run pathway` and the checks. See [Add a topic](ADD-A-TOPIC.md#a-pathway-after-global-review). Never edit the SVG.

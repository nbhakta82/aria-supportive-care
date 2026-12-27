# The graphical format: rules and the choices for methotrexate

**Status: a draft by AI agents (first design: Claude Fable 5.2; checked by GPT 6.2 Sol). Not reviewed by a clinician.** No design was provided for methotrexate on purpose: it was worked out from the new CPR, the four live pathways and their CPRs, and the team's Clinical Pathway Builder template.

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
| Words | As few as ARIA's (its four pathways have about 290 to 510 words; this one about 510): short lines, **no bullets**, every number with its unit, conditions beside the action they govern. Detail belongs in the section a box opens |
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

## Changing it

Edit `content/METH_SUPP/pathway.json`, then `npm run pathway` and the checks. See [Add a topic](ADD-A-TOPIC.md#a-pathway-after-global-review). Never edit the SVG.

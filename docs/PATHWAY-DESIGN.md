# The graphical format: rules and the choices for methotrexate

**Status: a draft by AI agents (first design: Claude Fable 5.2; checked by GPT 6.2 Sol). Not reviewed by a clinician.** No design was provided for methotrexate on purpose: it was worked out from the new CPR, the four live pathways and their CPRs, and the team's Clinical Pathway Builder template.

## Rules, from ARIA's four pathways and the builder template

| Part | Meaning |
|---|---|
| Card with a lilac strip | A section: clickable, opens its tab and part |
| White diamond, purple outline | A question; every outcome labelled Yes or No |
| Pale purple box with an arrow mark | An action (a box of the CPR's flowchart): clickable |
| Grey box, dashed leader | A note: not clickable |
| Red outline with alert mark | What to do when a resource is missing |
| Order | Topic and entry question, prevention, monitoring, management; time runs downwards |
| Words | Short, starting with a verb; every number with its unit; conditions beside the action they govern |
| Width | 1222 units, as ARIA's four; scaled into the page |

The builder asks for at most six tabs; this topic has five and Resources.

## Choices for methotrexate

- The three phases of prevention are numbered and carry the few numbers a bedside reader needs; the rest is in the tabs.
- Figure 1 of the CPR is the backbone of the management part, box by box, in its own order.
- Added to Figure 1 from the CPR's text, where the figure alone could mislead: folinic acid with glucarpidase, dose, latest time and repeat limit; monitoring for more than 48 hours afterwards; a nephrologist decides about dialysis; "from baseline"; a "No" does not rule out kidney injury.
- Not changed although questioned: fluids are increased before anuria is asked (Figure 1's order, question 2); "more than 2 SD higher" (question 5); peritoneal dialysis (question 3).
- The entry question is not CPR wording; it follows the entry question of ARIA's other pathways.
- The team's draft slides in the Portal work folder were not used as a source; they contain errors (see the questions page).

## Changing it

Edit `content/METH_SUPP/pathway.json`, then `npm run pathway` and the checks. See [Add a topic](ADD-A-TOPIC.md#a-pathway-after-global-review). Never edit the SVG.

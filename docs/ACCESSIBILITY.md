# Accessibility

Target: WCAG 2.2 AA, as for the other ARIA prototypes.

## Checked

| Check | Result |
|---|---|
| Automated check (axe) of every kind of page, the question form and the list of what the drawings leave out included, at 1440 and 390 pixels | No serious or critical finding (`e2e/journey.mjs`) |
| Sideways scrolling of the page at 1440, 1024 and 390 pixels | None; the pathway and wide tables scroll inside their own box |
| Pathway by keyboard | Tab reaches each clickable box, Enter and Space open it |
| Contrast | Colors of ARIA, with a darker grey where ARIA's is too faint |

## Not yet

- No test with a screen reader by a person. The pathway's Yes and No routes are not read as routes: offer the CPR's Figure 1 and the tabs, or a text version of the pathway.
- No test by a person with low vision or on real phones.
- On a phone the pathway is a list of its boxes; the branches are told in words ("Yes to ..."), not drawn. The whole drawing is one tap away.

## What ARIA must supply

Page language, skip link, page titles and focus after a change of page belong to ARIA's frame; `src/host/App.vue` shows them.

# Where these pages differ from ARIA, and why

Rule R4: the look is ARIA's. Every difference on purpose stands here. A difference that is not in this list is a mistake. **Kind:** *new* = asked for here. *safety* = ARIA's way could mislead. *reading* = contrast, keyboard or small screen. *test* = only on the test site. None is decided by the director yet.

| # | ARIA 6.3.0 | Here | Kind | Why |
|---|---|---|---|---|
| 1 | Care Book opens the topic list | A landing page with three boxes | new | Asked for, after the survivorship landing page |
| 2 | No view by cancer, no tools page | Both | new | Asked for |
| 3 | One address for every topic | Each topic and section has its own address | new | Links survive a reload and can be sent |
| 4 | Pathways are components drawn by hand | Drawn from data | new | Changes can be checked |
| 5 | Pathway boxes respond to the mouse only | Also Enter and Space, with a focus ring | reading | Keyboard users |
| 6 | No mark of adaptation seen in supportive care text | The CPR's adapted symbol beside adapted rows | safety | The reader sees what was adapted |
| 7 | Flowcharts only as images in text topics | The CPR's Figure 1 beside the Management text | safety | The pathway can be compared with the CPR's own figure |
| 8 | No review notes | "Under review" line that opens to the points, with a link to each question; open beside the text | safety | Open points of the CPR; remove in production |
| 9 | Updated badge only | Also a "draft, not reviewed" badge; CPR version in the information window; the CPR page under each section | safety | Rules R2 and R3 |
| 10 | Table footnotes without reference lists; no reference numbers | The same: reference lists under tables are under Resources instead | | As ARIA |
| 11 | Grey topic names very pale | A darker grey | reading | Contrast |
| 12 | Narrow screens: pathway scaled down | The same, with a "read as text" link | reading | Small text on a phone |
| 13 | St. Jude Sans | Open Sans stands in (the same letter widths). A copy in St. Jude Sans can be built on a computer that has the font files: `ARIA_FONTS=<folder> npm run preview:file` | test | The licensed font is not in the repository or a release. Inside ARIA the pages use ARIA's font |
| 14 | Partner logos in the footer, account, notifications | Names only; "not part of the prototype" | test | |
| 15 | "Select a Disease" opens treatment plans | Opens the supportive care map of that cancer | test | Treatment pages are elsewhere |
| 16 | Updated badge in a lighter green | A darker green | reading | White text needs the contrast |
| 17 | No footnote marks or abbreviation line in the four pathways | The marks * and †, and one abbreviation line | safety | The CPR's Figure 1 has a threshold note and a stop rule for fluids |
| 18 | No disclaimer or CPR link under a text view (not checked) | Both under each text view; under the pathway they are in the information window, as on ARIA | safety | Draft pages |

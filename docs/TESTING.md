# Testing

| Test | What it shows | Run |
|---|---|---|
| Content checks | For every topic: numbers of the pathway are in the CPR, quoted words are in the CPR, boxes open real sections, map and tools well formed, drawing up to date | `npm run check:content` |
| Web tests (`tests/`) | For every topic: every box opens a section, every question has Yes and No, the way to every other topic, its row in the README. Pages and routes, pathway clicks and keys, text-only format, unknown addresses, safe text, ARIA's text sizes, documents' links. The test site's page of what the drawings leave out (`tests/left-out.test.js`): every line, by kind of warning, under a heading that says it is left out of the drawing, one topic or all (a chosen one named at the top, with the way back to all), no form control, each page link to the CPR at its page, the made-up case under a line that says "this child"; and the strip above each drawing, with that topic's number of lines and the way to them, on no other page and not for a topic without lines or shown as text only. The list of changes for readers (`tests/effect.test.js`): words under a box, arrows, and files that are added or removed are listed, a new layout alone is not | `npm test` |
| Fixed rules in the code (`tests/rules.test.js`) | Only the colors of the ARIA Guide; the module takes its font from ARIA, sends nothing, stores nothing, imports nothing from the stand-in site, and uses `v-html` only in the files listed | `npm test` |
| Pipeline and team tools (`tests_tools/`) | For every topic: a drawing that has a plan (`pathway-plan.json`), laid out again, equals the committed one, everywhere; the CPR, read again from its Word file, equals the committed one, only where that file is kept (not on GitHub). A changed plan gives another drawing; a part left off stops the build; a pathway needs global review; Word and PowerPoint files are ignored, except the team's list of what the drawings leave out; that list (page, Word table and `src/host/left-out.json`, which the test site shows) holds the lines the program lists now, under the same numbers, and a private copy is refused inside the project; check-outs, rules and the website upload | `python3 -m unittest discover -s tests_tools` |
| Browser journey | The one-file preview: every internal link; for every topic every pathway box, also at phone width (the list: every box, its text size, each card; then the whole drawing), the words under a card, Back to the box, the marked words, and "Other topics"; text inside boxes, widths, accessibility, console errors; `--external` checks outside links | `npm run preview:file && npm run e2e` |
| Quotes of the map by cancer | Every quote is on its guideline page | `python3 pipeline/amg_map.py check` |

On GitHub each pull request runs all of them except the last (the browser journey only when something a page is made of has changed), rebuilds the documents and fails if they differ from the committed ones, and lists the sentences, pathway boxes and arrows that change. The preview file is kept as a download only when the browser journey ran and passed.

## Acceptance test in ARIA

To be done once the topic is in dev, by a clinician and a pharmacist:

1. Open methotrexate from the Care Book (for another topic: its own questions, boxes and pages). The badge and the Resources PDF show the same CPR version.
2. Follow each route of the pathway (measured: yes/no; glucarpidase: yes/no; anuric: yes/no; dialysis: yes/no) and compare each box with Figure 1 and pages 10 to 18 of the CPR.
3. Every box opens its section. Every dose, time and threshold in the sections matches the CPR.
4. On a phone and with the keyboard, the same.

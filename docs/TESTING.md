# Testing

| Test | What it shows | Run |
|---|---|---|
| Content checks | Numbers of the pathway are in the CPR, quoted words are in the CPR, boxes open real sections, map and tools well formed, drawing up to date | `npm run check:content` |
| Web tests (`tests/`) | Pages and routes, pathway clicks and keys, text-only format, unknown addresses, safe text, ARIA's text sizes, documents' links | `npm test` |
| Pipeline and team tools (`tests_tools/`) | The CPR as read equals the committed file; a part left off stops the build; a pathway needs global review; check-outs and rules | `python3 -m unittest discover -s tests_tools` |
| Browser journey | The one-file preview: every internal link, every pathway box, text inside boxes, widths, accessibility, console errors; `--external` checks outside links | `npm run preview:file && npm run e2e` |
| Quotes of the map by cancer | Every quote is on its guideline page | `python3 pipeline/amg_map.py check` |

On GitHub each pull request runs all of them except the last, rebuilds the documents and fails if they differ from the committed ones, lists the sentences that change, and keeps the preview file as a download.

## Acceptance test in ARIA

To be done once the topic is in dev, by a clinician and a pharmacist:

1. Open methotrexate from the Care Book. The badge and the Resources PDF show the same CPR version.
2. Follow each route of the pathway (measured: yes/no; glucarpidase: yes/no; anuric: yes/no; dialysis: yes/no) and compare each box with Figure 1 and pages 10 to 18 of the CPR.
3. Every box opens its section. Every dose, time and threshold in the sections matches the CPR.
4. On a phone and with the keyboard, the same.

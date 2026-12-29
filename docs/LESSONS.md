# Lessons, and what makes each one happen next time

These are the ARIA supportive care pages, and this is an index of what has gone wrong or nearly did. It is not a second procedure: the procedure stays in [ADD-A-TOPIC.md](ADD-A-TOPIC.md). Add a line whenever something goes wrong.

**Check** = a test or program that runs by itself. **Step** = the builder must do it. **Person** = only a human can.

## Before a topic

| Lesson | Applied by |
|---|---|
| Everything saved here is public at once, also on a branch | Step: ask before the first save of a new topic ([ADD-A-TOPIC.md](ADD-A-TOPIC.md#what-does-the-topic-team-send)) |
| The CPR Word files had to be taken out of the project: they are never published | Check: `.gitignore` ignores Word files (`tests_tools/test_pipeline.py`) |
| A Word style the reader does not know makes lists come out as plain paragraphs | Step: "A new topic", step 4 |
| A PDF's text can write some letters as other letters, so a passage of the Word file is not found | Check: `pipeline/read_cpr.py` stops where the Word file is; the reason goes into `pdf-differences.json` |
| A document was older than the program that writes it | Check: `.github/workflows/checks.yml` builds the documents again and fails if they differ |
| The test named "every topic" looked for topics in the scratch copy made for other tests, and read methotrexate only | Check: `tests_tools/test_pipeline.py` takes the topics of the project and fails if it did not visit each one |

## Drawing a pathway

| Lesson | Applied by |
|---|---|
| Patient cases come first, written from the CPR by a helper that has seen no drawing | Step: pathway step 2 |
| A drawing that cannot hold every warning must not drop one without saying so | Step: pathway step 3, count before drawing |
| A figure whose words exist only in a picture cannot be copied | Step: pathway step 4, named in the text and asked as a question |
| Shortening lost the conditions that make a sentence safe ([first pathway](../sources/METH_SUPP/second-reading.md), [sepsis](../sources/SEPSIS_SUPP/second-reading.md)) | Step: pathway step 7, the second reader |
| A heading must be true of every line under it ([design rules](PATHWAY-DESIGN.md)) | Step: pathway step 7 |
| A child with no symptoms missed the asparaginase hold: the "Yes" route did not mention it ([pancreatitis](../sources/PANC_SUPP/second-reading.md)) | Step: pathway step 2. Check: the case stays in `cases.json` (`npm run check:content`) |
| No arrow led into "Source Control" | Check: `scripts/check-content.mjs`, "nothing leads into box" |
| After a fix, reading the changed box again is not enough | Step: pathway step 8, every fault becomes a case, and the cases are walked |
| A line fitted its box on one computer and not on Linux | Check: the browser journey (`e2e/journey.mjs`); `pipeline/layout.py` keeps room to spare unless a plan says none |
| Some last edits were checked by the automatic checks only, not by a second reader | Person: the reading record says which |
| The list of what the drawings leave out lay on one computer, and the team never saw it | Step: it is a file of the project, linked from the README, written again after any change of a `cases.json` ([pathway step 10](ADD-A-TOPIC.md#a-pathway-after-global-review)). Check: `tests_tools/test_pipeline.py` fails when it is out of date |
| A list that only stood in a file on GitHub was not where the team looks | Step: the list is a page of the test site, linked from the home page and the header. Check: `tests/left-out.test.js` |
| A list that drops repeats by ignoring every sign could merge "<5" with ">5" and lose a line (found by review) | Check: `tests_tools/test_pipeline.py` keeps lines that differ by a sign |
| New tests that skip themselves when a package is missing were counted as tests switched off, and rule R5 stopped the change | Step: a test that needs the pipeline's packages goes into the class that already says so (`tests_tools/test_pipeline.py`, `Pipeline`); no new skip is written |

## Sharing and working together

| Lesson | Applied by |
|---|---|
| An edited override comment must not count | Check: `tools/rules.py`; `test_an_edited_comment_is_no_override` in `tests_tools/test_rules.py` |
| Trust must come only from the list already approved on GitHub | Check: `test_only_the_lead_trusts_and_github_follows_the_approved_list` in `tests_tools/test_work.py` |
| The lead's Approve must be enough for a colleague's change of look | Check: `test_the_leads_approve_is_enough_for_a_colleagues_look_change` in `tests_tools/test_work.py` |
| A released check-out must close its change | Check: `test_release_closes_the_open_change` in `tests_tools/test_work.py` |
| "Explain first" is not an answer that differs from a later one | Check: `tests_tools/test_answers.py` |
| A reply to an expert must keep signs such as < and > | Not yet covered |
| An expert must be told truly who can read an answer | Person |
| The list of what readers are told differently (`scripts/clinical-effect.mjs`) did not compare the panel text under a card's title, or the arrows with their Yes and No | Check: it compares both; `tests/effect.test.js` |
| That list did not name a compared file that was added or removed but held no sentence it reads | Check: every such file is named; `tests/effect.test.js` |
| Compared with the newest `main`, that list would call a topic that somebody else published since the work started "removed" | Step: the script compares with the version the work started from (tried by hand; no automatic test) |
| That list still does not compare the table titles, tab and section names or figure pictures of a topic, or anything of the pages by cancer, the Care Book lists or the review notes. A sentence moved to another place in the same document, and one of two identical sentences removed, do not show either | Not yet covered: a person reads those changes in the files |

## Learned in the other ARIA projects

| Lesson | Applied by |
|---|---|
| A link to the installed packages was saved and had to be removed (diseases) | Check: `.gitignore`, `tests_tools/test_pipeline.py` |
| A Word file can hold tracked changes that nobody accepted, and a reader can lose words without a sign (diseases). `pipeline/read_cpr.py` reads inserted words and leaves out deleted ones, but does not say there are tracked changes or handle moved text | Not yet covered: ask for a clean final Word file (Step: [What does the topic team send?](ADD-A-TOPIC.md#what-does-the-topic-team-send)) |
| "Identical" was reported by a program that had stopped early (diseases) | Person: read the end of the output, not only the result file |
| A green check does not mean that anybody reviewed anything (diseases) | Person: the second reading is a record in `sources/<KEY>/second-reading.md`, which no check reads |
| An automatic test must not open the person's own browser (survivorship) | Step: [AGENTS.md](../AGENTS.md#content) |

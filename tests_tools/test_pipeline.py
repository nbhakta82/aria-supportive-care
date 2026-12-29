"""The pipeline must copy the CPR exactly and never drop a part of it. Needs pipeline/requirements.txt."""
import contextlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

import gaps  # needs nothing installed to choose its lines

try:
    import build
    import docx
    import layout
    import read_cpr
except ImportError:
    build = docx = layout = read_cpr = None

TOPIC = "METH_SUPP"


def word_file(topic):
    """The Word file of a CPR is not in the repository. Where it is kept: this folder, or the main one beside .worktrees."""
    for root in (ROOT, Path(str(ROOT).split("/.worktrees/")[0])):
        path = root / "sources" / topic / "cpr.docx"
        if path.is_file():
            return path
    return None


@unittest.skipIf(read_cpr is None, "python-docx and PyMuPDF are not installed")
class Pipeline(unittest.TestCase):
    def setUp(self):
        self.copy = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.copy)
        for part in (f"sources/{TOPIC}", f"content/{TOPIC}"):
            shutil.copytree(ROOT / part, self.copy / part)
        self.roots = (build.ROOT, read_cpr.ROOT)
        build.ROOT = read_cpr.ROOT = self.copy
        self.addCleanup(self.restore)

    def restore(self):
        build.ROOT, read_cpr.ROOT = self.roots

    def recipe(self, change):
        path = self.copy / "content" / TOPIC / "topic.json"
        topic = json.loads(path.read_text(encoding="utf-8"))
        change(topic)
        path.write_text(json.dumps(topic), encoding="utf-8")

    def test_the_cpr_as_read_is_the_cpr_as_committed(self):
        word = word_file(TOPIC)
        if not word:
            self.skipTest("the Word file of the CPR is not on this computer")
        if word != self.copy / "sources" / TOPIC / "cpr.docx":
            shutil.copyfile(word, self.copy / "sources" / TOPIC / "cpr.docx")
        read_cpr.main(TOPIC)
        self.assertEqual((self.copy / "sources" / TOPIC / "cpr.json").read_text(encoding="utf-8"),
                         (ROOT / "sources" / TOPIC / "cpr.json").read_text(encoding="utf-8"))

    def test_a_part_of_the_cpr_left_off_every_page_stops_the_build(self):
        self.recipe(lambda t: t["tabs"][3]["sections"].pop(1))  # glucarpidase
        with self.assertRaises(SystemExit) as stopped:
            build.build(TOPIC)
        self.assertIn("on no page", str(stopped.exception))

    def test_a_pathway_needs_a_cpr_after_global_review(self):
        self.recipe(lambda t: t["review"].update(level="high-income"))
        with self.assertRaises(SystemExit) as stopped:
            build.build(TOPIC)
        self.assertIn("global review", str(stopped.exception))

    def test_for_every_topic_the_cpr_as_read_and_the_drawing_are_those_committed(self):
        # The project's own topics: build.topics() looks under the copy made by setUp, which holds one topic
        visited = []
        for topic in sorted(path.parent.name for path in ROOT.glob("content/*/topic.json")):
            visited.append(topic)
            with self.subTest(topic), tempfile.TemporaryDirectory() as copy:
                shutil.copytree(ROOT / "sources" / topic, Path(copy) / "sources" / topic)
                word = word_file(topic)
                if word:
                    shutil.copyfile(word, Path(copy) / "sources" / topic / "cpr.docx")
                    old, read_cpr.ROOT = read_cpr.ROOT, Path(copy)
                    try:
                        read_cpr.main(topic)
                    finally:
                        read_cpr.ROOT = old
                    self.assertEqual((Path(copy) / "sources" / topic / "cpr.json").read_text(encoding="utf-8"),
                                     (ROOT / "sources" / topic / "cpr.json").read_text(encoding="utf-8"))
                else:
                    print(f"{topic}: the Word file is not on this computer, so the CPR was not read again")
                plan = ROOT / "content" / topic / "pathway-plan.json"
                if plan.is_file():
                    self.assertEqual(layout.layout(json.loads(plan.read_text(encoding="utf-8"))),
                                     json.loads((plan.parent / "pathway.json").read_text(encoding="utf-8")))
        self.assertEqual(set(visited), {f.name for f in (ROOT / "content").iterdir() if (f / "topic.json").is_file()})
        self.assertGreater(len(visited), 1)

    def test_a_changed_plan_gives_another_drawing(self):
        plans = sorted(ROOT.glob("content/*/pathway-plan.json"))
        self.assertTrue(plans)
        for path in plans:
            with self.subTest(path.parent.name):
                plan = json.loads(path.read_text(encoding="utf-8"))  # a copy in memory: the file stays as it is
                drawn = json.loads((path.parent / "pathway.json").read_text(encoding="utf-8"))
                self.assertEqual(layout.layout(plan), drawn)
                node = next(n for n in plan["nodes"] if n.get("text"))
                node["text"] = [*node["text"], "Planted"]
                self.assertNotEqual(layout.layout(plan), drawn)

    def block(self, topic, words):
        blocks = json.loads((ROOT / "sources" / topic / "cpr.json").read_text(encoding="utf-8"))["blocks"]
        return next(b for b in blocks if b.get("text", "").startswith(words))

    def test_the_adapted_symbol_stands_where_the_pdf_prints_it(self):
        # In Word the symbol is tied to the paragraph before
        self.assertTrue(self.block("PANC_SUPP", "Consider transferring patients with significant").get("adapted"))
        self.assertFalse(self.block("PANC_SUPP", "Use a multidisciplinary approach").get("adapted"))

    def test_bullets_keep_their_level_and_or_keeps_its_place(self):
        self.assertEqual(self.block("PANC_SUPP", "Consider a low-fat diet")["level"], 3)
        self.assertEqual(self.block("SEPSIS_SUPP", "Escalating or high-dose")["level"], 4)
        document = json.loads((ROOT / "content/PANC_SUPP/documents/SUPPORTIVE_CARE_DIAGNOSIS.json").read_text(encoding="utf-8"))
        rows = document["supportive_care_diagnosis_val"][0]["diagnosis"][1]["sectiondetails"]
        at = next(i for i, r in enumerate(rows) if r["description"] == "**OR**")
        self.assertTrue(rows[at - 1]["description"].startswith("Pain completely resolves"))
        self.assertTrue(rows[at + 1]["description"].startswith("Complete normalization"))

    # The list for the team. These read the project's own files under ROOT and gaps.ROOT, which setUp does not redirect
    def publish(self, plant=None):
        """The team's two files, written from a copy of the committed cases: their text and their words."""
        with tempfile.TemporaryDirectory() as folder:
            copy = Path(folder)
            (copy / "docs").mkdir()
            for path in [*ROOT.glob("sources/*/cases.json"), *ROOT.glob("content/*/*.json")]:
                (copy / path.relative_to(ROOT)).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(path, copy / path.relative_to(ROOT))
            if plant:
                path = copy / "sources" / TOPIC / "cases.json"
                cases = json.loads(path.read_text(encoding="utf-8"))
                cases["warnings"].append(plant)
                path.write_text(json.dumps(cases), encoding="utf-8")
            with mock.patch.object(gaps, "ROOT", copy), contextlib.redirect_stdout(io.StringIO()):
                gaps.main(["--publish"])
            return (copy / gaps.PAGE).read_text(encoding="utf-8"), self.words(copy / gaps.TABLE)

    def words(self, path):
        document = docx.Document(path)
        return ([p.text for p in document.paragraphs],
                [[[c.text for c in row.cells] for row in table.rows] for table in document.tables])

    def test_the_teams_page_is_what_the_program_writes_now(self):
        self.assertEqual((ROOT / gaps.PAGE).read_text(encoding="utf-8"), self.publish()[0],
                         "run python3 pipeline/gaps.py --publish")

    def test_the_teams_word_table_holds_the_lines_the_program_lists_now(self):
        expected = []
        for path in sorted(ROOT.glob("sources/*/cases.json")):
            lines = gaps.rows(json.loads(path.read_text(encoding="utf-8")))
            expected.append([[str(n), i.get("say", ""), str(i["page"]), gaps.plain(i["quote"])]
                             for n, i in enumerate(lines, 1)])
        committed = self.words(ROOT / gaps.TABLE)
        self.assertEqual([[row[:4] for row in table[1:]] for table in committed[1]], expected,
                         "run python3 pipeline/gaps.py --publish")
        # Headings, instructions and the empty column to mark too
        self.assertEqual(committed, self.publish()[1], "run python3 pipeline/gaps.py --publish")

    def test_a_new_harmful_gap_makes_the_teams_files_out_of_date(self):
        text, words = self.publish({"page": 99, "quote": "Planted words", "say": "Planted line",
                                    "not_drawn": "planted", "harm": "high"})
        self.assertIn("Planted line", text)
        self.assertNotEqual((ROOT / gaps.PAGE).read_text(encoding="utf-8"), text)
        self.assertNotEqual(self.words(ROOT / gaps.TABLE), words)
        # A returned file is matched to its list by the version, the same in both files
        version = lambda text: re.search(r"List version: ([0-9a-f]{8})", text)[1]
        self.assertEqual(version(str(words)), version(text))
        self.assertNotEqual(version(text), version((ROOT / gaps.PAGE).read_text(encoding="utf-8")))

    def test_publishing_again_rewrites_the_word_file_only_when_its_words_change(self):
        with tempfile.TemporaryDirectory() as folder:
            copy = Path(folder)
            (copy / "docs").mkdir()
            for part in ("sources", "content"):
                for path in ROOT.glob(f"{part}/*/*.json"):
                    (copy / path.relative_to(ROOT)).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(path, copy / path.relative_to(ROOT))
            table = copy / gaps.TABLE
            with mock.patch.object(gaps, "ROOT", copy), contextlib.redirect_stdout(io.StringIO()):
                gaps.publish()
                # A mark outside the words: it is lost if the file is written again, however soon
                document = docx.Document(table)
                document.core_properties.title = "first"
                document.save(table)
                first = table.read_bytes()
                gaps.publish()
                self.assertEqual(table.read_bytes(), first)
                path = copy / "sources" / TOPIC / "cases.json"
                cases = json.loads(path.read_text(encoding="utf-8"))
                cases["warnings"].append({"page": 99, "quote": "Planted words", "say": "Planted line",
                                          "not_drawn": "planted", "harm": "high"})
                path.write_text(json.dumps(cases), encoding="utf-8")
                gaps.publish()
                self.assertIn("Planted line", str(self.words(table)))
                # A new CPR version changes a line above the tables, and no line of the list
                path = copy / "content" / TOPIC / "cpr-info.json"
                info = json.loads(path.read_text(encoding="utf-8"))
                path.write_text(json.dumps({**info, "version": "99.9"}), encoding="utf-8")
                gaps.publish()
                self.assertIn("CPR version 99.9", str(self.words(table)))


class Gaps(unittest.TestCase):
    def test_the_experts_list_holds_each_harmful_gap_once(self):
        item = lambda page, quote, **more: {"page": page, "quote": quote, "not_drawn": "missing", "harm": "high", **more}
        cases = {"cases": [{"must": [item(9, "Never give X.")]}],
                 "warnings": [item(9, "Never give X"), item(2, "Stop Y."), item(3, "Detail", harm="low"),
                              {"page": 4, "quote": "Drawn", "box": "a", "drawn": "Drawn"}]}
        self.assertEqual([i["page"] for i in gaps.rows(cases)], [2, 9])

    def test_lines_that_differ_by_a_sign_or_a_number_are_both_kept(self):
        def lines(*quotes):
            items = [{"page": 9, "quote": q, "not_drawn": "missing", "harm": "high"} for q in quotes]
            return len(gaps.rows({"cases": [], "warnings": items}))

        for a, b in (("<5", ">5"), ("≥10%", "10%"), ("≥10%", "≤10%"), ("0.5 mg", "5 mg"), ("5 mg/kg", "5 mg")):
            with self.subTest(a=a, b=b):
                self.assertEqual(lines(a, b), 2)
        self.assertEqual(lines("Never give X.", "never  give\nx", "Never give X:"), 1)

    def test_the_list_version_changes_with_any_line(self):
        line = {"page": 9, "say": "Hold X", "quote": "Hold X if >5."}
        version = gaps.list_version([("A", [line])])
        self.assertEqual(gaps.list_version([("A", [dict(line)])]), version)
        for change in ({"page": 10}, {"say": "Stop X"}, {"quote": "Hold X if <5."}):
            with self.subTest(change):
                self.assertNotEqual(gaps.list_version([("A", [{**line, **change}])]), version)
        self.assertNotEqual(gaps.list_version([("A", [line, line])]), version)

    # src/host/left-out.json is the same list for the test site
    def test_the_sites_list_is_what_the_program_writes_now(self):
        self.assertEqual((ROOT / gaps.LIST).read_text(encoding="utf-8"), gaps.site_list(gaps.collect()),
                         "run python3 pipeline/gaps.py --publish")

    def test_the_sites_list_has_the_numbers_words_and_versions_of_the_teams_page(self):
        data = json.loads((ROOT / gaps.LIST).read_text(encoding="utf-8"))
        page = (ROOT / gaps.PAGE).read_text(encoding="utf-8")
        rows = [f"| {line['number']} | {gaps.cell(line['say'])} | {line['page']} | {gaps.cell(line['quote'])} |"
                for topic in data["topics"] for line in topic["lines"]]
        self.assertEqual([row for row in page.splitlines() if re.match(r"\| \d", row)], rows)
        for words in (data["purpose"], gaps.version_line(data["version"]), data["about"]):
            self.assertIn(words, page)
        for topic in data["topics"]:
            self.assertIn(f"## {topic['name']}: {len(topic['lines'])} lines\n\n{topic['cpr']} · ", page)

    def test_a_line_from_a_patient_case_carries_who_that_child_is(self):
        data = json.loads(gaps.site_list(gaps.collect()))
        for topic in data["topics"]:
            cases = json.loads((ROOT / "sources" / topic["key"] / "cases.json").read_text(encoding="utf-8"))["cases"]
            for line in topic["lines"]:
                # The first case with the passage, as the list takes its words; a warning has no case
                first = next((c for c in cases for m in c["must"]
                              if m.get("not_drawn") and m.get("harm") == "high" and m["page"] == line["page"]
                              and gaps.passage(gaps.plain(m["quote"])) == gaps.passage(line["quote"])), None)
                self.assertEqual(line.get("case"), first and {"id": first["id"], "child": first["child"]})
                if "this child" in f"{line['say']} {line['quote']} {line['not_drawn']}".lower():
                    self.assertIsNotNone(first, f"{topic['name']} line {line['number']} does not say which child")

    def test_a_planted_line_changes_the_sites_list(self):
        with tempfile.TemporaryDirectory() as folder:
            copy = Path(folder)
            for path in [*ROOT.glob("sources/*/cases.json"), *ROOT.glob("content/*/*.json")]:
                (copy / path.relative_to(ROOT)).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(path, copy / path.relative_to(ROOT))
            path = copy / "sources" / TOPIC / "cases.json"
            cases = json.loads(path.read_text(encoding="utf-8"))
            cases["warnings"].append({"page": 99, "quote": "Planted words", "say": "Planted line",
                                      "not_drawn": "planted", "harm": "high"})
            path.write_text(json.dumps(cases), encoding="utf-8")
            with mock.patch.object(gaps, "ROOT", copy):
                planted = gaps.site_list(gaps.collect())
        committed = (ROOT / gaps.LIST).read_text(encoding="utf-8")
        self.assertNotEqual(planted, committed)
        before, after = json.loads(committed), json.loads(planted)
        self.assertNotEqual(after["version"], before["version"])
        count = lambda data: sum(len(topic["lines"]) for topic in data["topics"])
        self.assertEqual(count(after), count(before) + 1)
        line = next(x for t in after["topics"] for x in t["lines"] if x["say"] == "Planted line")
        # A line without a kind of warning stands under "other"
        self.assertEqual((line["kind"], line["quote"], line["not_drawn"]), ("other", "Planted words", "planted"))

    def test_a_private_copy_is_never_written_inside_the_project(self):
        for folder in (ROOT, ROOT / "docs"):
            with self.subTest(folder), mock.patch.object(gaps, "write") as write:
                with self.assertRaises(SystemExit) as stopped, contextlib.redirect_stdout(io.StringIO()):
                    gaps.main([TOPIC, "--out", str(folder)])
                self.assertIn("outside the project", str(stopped.exception))
                write.assert_not_called()


class Ignored(unittest.TestCase):
    """What Git must not take up. Needs only git, so it also runs where the pipeline's packages are missing."""
    def ignored(self, name):
        # --no-index: a file that is saved already is judged by the patterns too
        command = ["git", "-c", f"core.excludesFile={os.devnull}", "check-ignore", "--no-index", "-q", name]
        code = subprocess.run(command, cwd=ROOT).returncode
        self.assertIn(code, (0, 1))
        return code == 0

    def test_office_files_and_a_link_to_the_packages_are_ignored_and_the_pdfs_are_not(self):
        # Nothing stands at docs/node_modules, so only the pattern without a slash, which takes a link too, matches it
        for name in ("node_modules", "docs/node_modules", "sources/METH_SUPP/cpr.docx", "sources/NEW_SUPP/CPR Final.DOCX",
                     "x/Old.DOC", "x/Old.ppt", "x/Slides.Pptx", "STATUS.md"):
            with self.subTest(name):
                self.assertTrue(self.ignored(name))
        for name in ("sources/METH_SUPP/cpr.pdf", "public/cpr/METH_SUPP.pdf", "README.md"):
            with self.subTest(name):
                self.assertFalse(self.ignored(name))

    def test_the_teams_list_is_the_one_word_file_that_is_not_ignored(self):
        self.assertFalse(self.ignored(gaps.TABLE))
        for name in ("docs/Other.docx", "docs/Missing-from-the-drawings - marked.docx", "x/Missing-from-the-drawings.docx",
                     "sources/METH_SUPP/cpr.docx"):
            with self.subTest(name):
                self.assertTrue(self.ignored(name))


if __name__ == "__main__":
    unittest.main()

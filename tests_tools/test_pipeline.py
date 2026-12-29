"""The pipeline must copy the CPR exactly and never drop a part of it. Needs pipeline/requirements.txt."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

import gaps  # needs nothing installed to choose its lines

try:
    import build
    import layout
    import read_cpr
except ImportError:
    build = layout = read_cpr = None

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


class Gaps(unittest.TestCase):
    def test_the_experts_list_holds_each_harmful_gap_once(self):
        item = lambda page, quote, **more: {"page": page, "quote": quote, "not_drawn": "missing", "harm": "high", **more}
        cases = {"cases": [{"must": [item(9, "Never give X.")]}],
                 "warnings": [item(9, "Never give X"), item(2, "Stop Y."), item(3, "Detail", harm="low"),
                              {"page": 4, "quote": "Drawn", "box": "a", "drawn": "Drawn"}]}
        self.assertEqual([i["page"] for i in gaps.rows(cases)], [2, 9])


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


if __name__ == "__main__":
    unittest.main()

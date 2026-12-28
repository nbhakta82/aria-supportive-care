"""The pipeline must copy the CPR exactly and never drop a part of it. Needs pipeline/requirements.txt."""
import json
import shutil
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
        for topic in build.topics():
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


if __name__ == "__main__":
    unittest.main()

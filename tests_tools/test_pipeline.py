"""The pipeline must copy the CPR exactly and never drop a part of it. Needs pipeline/requirements.txt."""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

try:
    import build
    import layout
    import read_cpr
except ImportError:
    build = layout = read_cpr = None

TOPIC = "METH_SUPP"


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
                old, read_cpr.ROOT = read_cpr.ROOT, Path(copy)
                try:
                    read_cpr.main(topic)
                finally:
                    read_cpr.ROOT = old
                self.assertEqual((Path(copy) / "sources" / topic / "cpr.json").read_text(encoding="utf-8"),
                                 (ROOT / "sources" / topic / "cpr.json").read_text(encoding="utf-8"))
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


if __name__ == "__main__":
    unittest.main()

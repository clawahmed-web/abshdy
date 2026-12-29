import importlib.util
import unittest
from pathlib import Path

MODULE = Path(__file__).parents[1] / "Validate-ChapterGraph.py"
SPEC = importlib.util.spec_from_file_location("chapter_graph_validator", MODULE)
VALIDATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(VALIDATOR)

class ChapterGraphValidatorTests(unittest.TestCase):
    def setUp(self):
        self.graph = {
            "version": 1, "start": "start",
            "endingLabels": {"end": "Ending"},
            "nodes": [
                {"id": "start", "chapter": 1, "choices": [["continue", "end"]]},
                {"id": "end", "chapter": 1, "ending": True, "choices": []}
            ]
        }

    def test_accepts_consistent_graph(self):
        self.assertEqual(VALIDATOR.validate(self.graph), [])

    def test_rejects_missing_target(self):
        self.graph["nodes"][0]["choices"][0][1] = "missing"
        self.assertTrue(any("target does not exist" in e for e in VALIDATOR.validate(self.graph)))

    def test_rejects_duplicate_ids(self):
        self.graph["nodes"].append(dict(self.graph["nodes"][1]))
        self.assertTrue(any("duplicate node id" in e for e in VALIDATOR.validate(self.graph)))

    def test_rejects_ending_label_mismatch(self):
        self.graph["endingLabels"] = {}
        self.assertTrue(any("endingLabels keys" in e for e in VALIDATOR.validate(self.graph)))

    def test_rejects_invalid_choice_shape(self):
        self.graph["nodes"][0]["choices"] = [["only-one"]]
        self.assertTrue(any("choice_id, target_id" in e for e in VALIDATOR.validate(self.graph)))

if __name__ == "__main__":
    unittest.main()

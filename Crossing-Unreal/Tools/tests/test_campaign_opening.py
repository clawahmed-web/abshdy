import json
import importlib.util
from pathlib import Path
import unittest

SCRIPT = Path(__file__).parents[1] / "Validate-CampaignOpening.py"
SPEC = importlib.util.spec_from_file_location("campaign_opening_validator", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)
validate = MODULE.validate


class CampaignOpeningTests(unittest.TestCase):
    def setUp(self):
        self.data = {"version": 2, "start": "farm", "nodes": [
            {"id": "farm", "choices": {"approach": "city"}},
            {"id": "city", "ending": True}
        ]}

    def test_rejects_duplicate_json_object_keys(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key"):
            json.loads('{"id":"farm","id":"city"}', object_pairs_hook=MODULE._reject_duplicate_keys)

    def test_accepts_valid_outline(self):
        self.assertEqual(validate(self.data), [])

    def test_rejects_missing_choice_target(self):
        self.data["nodes"][0]["choices"]["approach"] = "missing"
        self.assertTrue(any("missing target" in e for e in validate(self.data)))

    def test_rejects_duplicate_ids(self):
        self.data["nodes"].append({"id": "farm"})
        self.assertTrue(any("duplicate node id" in e for e in validate(self.data)))

    def test_rejects_invalid_choice_shape(self):
        self.data["nodes"][0]["choices"] = ["city"]
        self.assertTrue(any("choices must be an object" in e for e in validate(self.data)))

    def test_rejects_excessive_node_count(self):
        self.data["nodes"] = [{"id": f"n{i}"} for i in range(501)]
        self.data["start"] = "n0"
        self.assertTrue(any("nodes exceeds limit" in e for e in validate(self.data)))

    def test_rejects_excessive_choice_count(self):
        self.data["nodes"][0]["choices"] = {f"choice{i}": "city" for i in range(65)}
        self.assertTrue(any("choices exceeds limit" in e for e in validate(self.data)))

    def test_rejects_terminal_node_with_next_edge(self):
        self.data["nodes"][1]["next"] = "farm"
        self.assertTrue(any("terminal but declares outgoing transitions" in e for e in validate(self.data)))

    def test_rejects_terminal_node_with_choices(self):
        self.data["nodes"][1]["choices"] = {"continue": "farm"}
        self.assertTrue(any("terminal but declares outgoing transitions" in e for e in validate(self.data)))


if __name__ == "__main__":
    unittest.main()

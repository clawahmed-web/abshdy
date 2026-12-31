"""Regression tests for the user-authored Crossing CampaignOpening graph."""
import copy
import json
from pathlib import Path
import unittest

from validate_campaign_opening import DuplicateJSONKeyError, load_campaign_json, validate_campaign

DATA = Path(__file__).parents[2] / "Design" / "CampaignOpening.json"


class CampaignOpeningValidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA.read_text(encoding="utf-8"))

    def test_nested_duplicate_json_object_key_is_rejected(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "duplicate.json"
            path.write_text('{"nodes":[{"id":"a","meta":{"state":1,"state":2}}]}', encoding="utf-8")
            with self.assertRaisesRegex(DuplicateJSONKeyError, "duplicate JSON object key: state"):
                load_campaign_json(path)

    def test_same_key_in_separate_objects_is_allowed(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "separate.json"
            path.write_text('{"left":{"id":"a"},"right":{"id":"b"}}', encoding="utf-8")
            self.assertEqual(load_campaign_json(path), {"left":{"id":"a"},"right":{"id":"b"}})

    def test_current_approved_graph_is_valid(self):
        self.assertEqual(validate_campaign(self.data), [])

    def test_missing_choice_target_is_rejected(self):
        data = copy.deepcopy(self.data)
        data["nodes"][0]["choices"]["approach"] = "missing"
        self.assertTrue(any("references missing node" in e for e in validate_campaign(data)))

    def test_duplicate_node_id_is_rejected(self):
        data = copy.deepcopy(self.data)
        data["nodes"][1]["id"] = data["nodes"][0]["id"]
        self.assertTrue(any("duplicate node id" in e for e in validate_campaign(data)))

    def test_unreachable_node_is_rejected(self):
        data = copy.deepcopy(self.data)
        data["nodes"].append({"id": "orphan", "ending": True})
        self.assertTrue(any("unreachable nodes" in e for e in validate_campaign(data)))

    def test_pending_story_branch_is_allowed_without_inventing_content(self):
        pending = next(n for n in self.data["nodes"] if n.get("status") == "continuation pending")
        self.assertIn(pending["id"], {n["id"] for n in self.data["nodes"]})
        self.assertEqual(validate_campaign(self.data), [])

    def test_non_boolean_ending_is_rejected(self):
        data = copy.deepcopy(self.data)
        data["nodes"][1]["ending"] = "true"
        self.assertTrue(any(".ending must be a boolean" in e for e in validate_campaign(data)))

    def test_unknown_node_status_is_rejected(self):
        data = copy.deepcopy(self.data)
        data["nodes"][-1]["status"] = "complete"
        self.assertTrue(any(".status has an unsupported value" in e for e in validate_campaign(data)))


if __name__ == "__main__":
    unittest.main()

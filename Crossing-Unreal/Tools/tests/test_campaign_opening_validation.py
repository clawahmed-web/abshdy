"""Regression tests for the user-authored Crossing CampaignOpening graph."""
import copy
import json
from pathlib import Path
import unittest
import contextlib
import io
import tempfile
from unittest.mock import patch

from validate_campaign_opening import main

from validate_campaign_opening import reject_duplicate_object_keys, validate_campaign

DATA = Path(__file__).parents[2] / "Design" / "CampaignOpening.json"


class CampaignOpeningValidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA.read_text(encoding="utf-8"))

    def test_duplicate_json_object_keys_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: id"):
            json.loads('{"id":"first","id":"second"}', object_pairs_hook=reject_duplicate_object_keys)

    def test_nested_duplicate_json_object_keys_are_rejected(self):
        payload = '{"nodes":[{"id":"first","meta":{"state":1,"state":2}}]}'
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: state"):
            json.loads(payload, object_pairs_hook=reject_duplicate_object_keys)

    def test_same_key_name_in_distinct_objects_is_allowed(self):
        payload = '{"nodes":[{"id":"one"},{"id":"two"}]}'
        parsed = json.loads(payload, object_pairs_hook=reject_duplicate_object_keys)
        self.assertEqual([node["id"] for node in parsed["nodes"]], ["one", "two"])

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

    def test_cli_accepts_current_campaign_and_reports_node_count(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "campaign.json"
            path.write_text(json.dumps(self.data), encoding="utf-8")
            output = io.StringIO()
            with patch("sys.argv", ["validate_campaign_opening.py", str(path)]), contextlib.redirect_stdout(output):
                code = main()
            self.assertEqual(code, 0)
            self.assertIn(f"valid ({len(self.data['nodes'])} nodes)", output.getvalue())

    def test_cli_rejects_duplicate_json_keys_without_story_mutation(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "campaign.json"
            path.write_text('{"version":2,"version":2,"start":"x","nodes":[]}', encoding="utf-8")
            output = io.StringIO()
            with patch("sys.argv", ["validate_campaign_opening.py", str(path)]), contextlib.redirect_stdout(output):
                code = main()
            self.assertEqual(code, 2)
            self.assertIn("duplicate JSON object key", output.getvalue())


if __name__ == "__main__":
    unittest.main()

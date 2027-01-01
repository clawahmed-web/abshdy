"""Regression tests for the user-authored Crossing CampaignOpening graph."""
import copy
import json
from pathlib import Path
import unittest

from validate_campaign_opening import CampaignJsonEncodingError, CampaignJsonSizeError, MAX_CAMPAIGN_JSON_BYTES, parse_campaign_json, validate_campaign

DATA = Path(__file__).parents[2] / "Design" / "CampaignOpening.json"


class CampaignOpeningValidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA.read_text(encoding="utf-8"))

    def test_current_approved_graph_is_valid(self):
        self.assertEqual(validate_campaign(self.data), [])

    def test_duplicate_top_level_json_key_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: version"):
            parse_campaign_json('{"version":2,"version":2,"start":"farm","nodes":[]}')

    def test_duplicate_nested_json_key_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: id"):
            parse_campaign_json('{"version":2,"start":"farm","nodes":[{"id":"farm","meta":{"id":"one","id":"two"}}]}')

    def test_escaped_equivalent_json_keys_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: version"):
            parse_campaign_json('{"version":2,"\\u0076ersion":2,"start":"farm","nodes":[]}')


    def test_nonstandard_numeric_constants_are_rejected(self):
        for token in ("NaN", "Infinity", "-Infinity"):
            with self.subTest(token=token):
                with self.assertRaisesRegex(ValueError, "non-standard JSON numeric constant"):
                    parse_campaign_json('{"version":2,"start":"farm","nodes":[],"extra":' + token + '}')

    def test_overflowing_json_float_is_rejected(self):
        for token in ("1e999", "-1e999"):
            with self.subTest(token=token):
                with self.assertRaisesRegex(ValueError, "outside finite range"):
                    parse_campaign_json('{"version":2,"start":"farm","nodes":[],"score":' + token + '}')

    def test_finite_json_numbers_remain_valid(self):
        parsed = parse_campaign_json('{"version":2,"start":"farm","nodes":[],"score":1.25}')
        self.assertEqual(parsed["score"], 1.25)

    def test_oversized_campaign_json_is_rejected_before_parsing(self):
        source = '{"payload":"' + ('x' * MAX_CAMPAIGN_JSON_BYTES) + '"}'
        with self.assertRaisesRegex(CampaignJsonSizeError, "exceeds"):
            parse_campaign_json(source)

    def test_unpaired_surrogate_text_is_rejected_as_invalid_unicode(self):
        with self.assertRaises(CampaignJsonEncodingError):
            parse_campaign_json('{"payload":"\ud800"}')

    def test_multibyte_utf8_campaign_size_is_bounded_by_bytes(self):
        source = '{"payload":"' + ('é' * (MAX_CAMPAIGN_JSON_BYTES // 2 + 1)) + '"}'
        with self.assertRaises(CampaignJsonSizeError):
            parse_campaign_json(source)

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

import json
import unittest
from pathlib import Path

from validate_campaign_opening import CampaignValidationError, load_campaign_text, validate_campaign


class CampaignOpeningValidationTests(unittest.TestCase):
    def test_current_approved_outline_is_structurally_valid(self):
        path = Path(__file__).resolve().parents[1] / "Design" / "CampaignOpening.json"
        counts = load_campaign_text(path.read_text(encoding="utf-8"))
        self.assertEqual(counts["nodes"], 12)
        self.assertEqual(counts["endings"], 1)
        self.assertGreater(counts["pending"], 0)

    def test_rejects_duplicate_ids_and_dangling_edges(self):
        duplicate = {"version": 2, "status": "outline", "start": "a",
                     "nodes": [{"id": "a", "ending": True}, {"id": "a", "ending": True}]}
        with self.assertRaisesRegex(CampaignValidationError, "duplicate campaign node id"):
            validate_campaign(duplicate)
        dangling = {"version": 2, "status": "outline", "start": "a",
                    "nodes": [{"id": "a", "next": "missing"}, {"id": "end", "ending": True}]}
        with self.assertRaisesRegex(CampaignValidationError, "references missing node"):
            validate_campaign(dangling)

    def test_rejects_invalid_choice_shape_and_missing_start(self):
        malformed = {"version": 2, "status": "outline", "start": "missing",
                     "nodes": [{"id": "a", "choices": ["bad"]}, {"id": "end", "ending": True}]}
        with self.assertRaises(CampaignValidationError):
            validate_campaign(malformed)

    def test_allows_explicit_pending_continuations_without_inventing_content(self):
        campaign = {"version": 2, "status": "approved outline", "start": "a",
                    "nodes": [{"id": "a", "next": "pending"},
                              {"id": "pending", "status": "continuation pending"},
                              {"id": "end", "ending": True}]}
        counts = validate_campaign(campaign)
        self.assertEqual(counts["pending"], 1)

    def test_rejects_duplicate_json_keys_and_nonstandard_numbers(self):
        for source in ('{"version":2,"version":2}', '{"version":2,"x":NaN}'):
            with self.subTest(source=source), self.assertRaises(CampaignValidationError):
                load_campaign_text(source)


    def test_rejects_oversized_and_invalid_unicode_sources(self):
        with self.assertRaisesRegex(CampaignValidationError, "byte limit"):
            load_campaign_text(" " * (1_000_001))
        with self.assertRaisesRegex(CampaignValidationError, "invalid Unicode"):
            load_campaign_text(chr(0xD800))

    def test_rejects_excessively_nested_json_without_leaking_recursion_error(self):
        source = '{"version":2,"status":"outline","start":"a","nodes":[{"id":"a","ending":true}],"unresolved":' + "[" * 65 + '"nested"' + "]" * 65 + "}"
        with self.assertRaisesRegex(CampaignValidationError, "nesting"):
            load_campaign_text(source)

    def test_brackets_and_escaped_quotes_inside_strings_do_not_count_as_nesting(self):
        campaign = {"version": 2, "status": "outline", "start": "a",
                    "nodes": [{"id": "a", "ending": True}],
                    "unresolved": ['text with ' + ('[{(' * 100) + ' and an escaped quote: " still text']}
        counts = validate_campaign(campaign)
        self.assertEqual(counts["nodes"], 1)

    def test_rejects_unknown_root_and_node_fields(self):
        root_extra = {"version": 2, "status": "outline", "start": "a",
                      "nodes": [{"id": "a", "ending": True}], "script": "not allowed"}
        node_extra = {"version": 2, "status": "outline", "start": "a",
                      "nodes": [{"id": "a", "ending": True, "execute": "not allowed"}]}
        for campaign in (root_extra, node_extra):
            with self.subTest(campaign=campaign), self.assertRaises(CampaignValidationError):
                validate_campaign(campaign)

    def test_rejects_boolean_version_and_outgoing_ending_edges(self):
        for campaign in (
            {"version": True, "status": "x", "start": "a", "nodes": [{"id": "a", "ending": True}]},
            {"version": 2, "status": "x", "start": "a",
             "nodes": [{"id": "a", "ending": True, "next": "b"}, {"id": "b", "ending": True}]},
        ):
            with self.subTest(campaign=campaign), self.assertRaises(CampaignValidationError):
                validate_campaign(campaign)


if __name__ == "__main__":
    unittest.main()

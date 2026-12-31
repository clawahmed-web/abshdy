import json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parents[1]))
from validate_campaign_opening import ValidationError, unique_object, validate

class CampaignOpeningTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path(__file__).parents[2].joinpath("Design/CampaignOpening.json").read_text(encoding="utf-8"))

    def test_current_campaign_structure(self):
        self.assertEqual(validate(self.data), 12)

    def test_duplicate_json_keys_rejected(self):
        with self.assertRaises(ValidationError):
            json.loads('{"id":"a","id":"b"}', object_pairs_hook=unique_object)

    def test_duplicate_node_ids_rejected(self):
        self.data["nodes"].append(dict(self.data["nodes"][0]))
        with self.assertRaises(ValidationError): validate(self.data)

    def test_missing_start_rejected(self):
        self.data["start"] = "missing"
        with self.assertRaises(ValidationError): validate(self.data)

    def test_missing_choice_target_rejected(self):
        self.data["nodes"][0]["choices"]["bad"] = "missing"
        with self.assertRaises(ValidationError): validate(self.data)

    def test_next_and_choices_rejected(self):
        self.data["nodes"][0]["next"] = "home_end"
        with self.assertRaises(ValidationError): validate(self.data)

    def test_non_object_node_rejected(self):
        self.data["nodes"].append("not-a-node")
        with self.assertRaises(ValidationError): validate(self.data)

if __name__ == "__main__":
    unittest.main()

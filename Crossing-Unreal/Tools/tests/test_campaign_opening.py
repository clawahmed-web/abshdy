import unittest
from validate_campaign_opening import validate

class CampaignOpeningTests(unittest.TestCase):
    def setUp(self):
        self.data = {"version": 2, "start": "farm", "nodes": [
            {"id": "farm", "choices": {"approach": "city"}},
            {"id": "city", "ending": True}
        ]}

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

if __name__ == "__main__":
    unittest.main()

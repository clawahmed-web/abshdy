import importlib.util
import json
from pathlib import Path
import unittest

SCRIPT = Path(__file__).parents[1] / "Validate-CampaignOpening.py"
SPEC = importlib.util.spec_from_file_location("campaign_opening_validator", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


class DuplicateKeyRegressionTests(unittest.TestCase):
    def loads(self, raw):
        return json.loads(raw, object_pairs_hook=MODULE._reject_duplicate_keys)

    def test_rejects_duplicate_key_in_nested_object(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: id"):
            self.loads('{"version":2,"nodes":[{"id":"farm","meta":{"id":1,"id":2}}]}')

    def test_rejects_duplicate_key_in_later_array_item(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: id"):
            self.loads('{"nodes":[{"id":"farm"},{"id":"city","id":"palace"}]}')

    def test_allows_same_key_in_distinct_objects(self):
        data = self.loads('{"nodes":[{"id":"farm"},{"id":"city"}]}')
        self.assertEqual([node["id"] for node in data["nodes"]], ["farm", "city"])

    def test_rejects_duplicate_root_key(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON object key: version"):
            self.loads('{"version":2,"version":2,"nodes":[]}')

if __name__ == "__main__":
    unittest.main()

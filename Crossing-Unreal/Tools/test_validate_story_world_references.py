import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / 'Tools' / 'validate_story_world.py'
SPEC = importlib.util.spec_from_file_location('validate_story_world', MODULE_PATH)
VALIDATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(VALIDATOR)


class StoryWorldReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = json.loads((ROOT / 'Design' / 'ChapterGraph.json').read_text(encoding='utf-8'))
        cls.world = (ROOT / 'Docs' / 'WORLD_PLAN.md').read_text(encoding='utf-8')

    def test_approved_graph_still_validates(self):
        result = VALIDATOR.validate(self.graph, self.world)
        self.assertEqual(result['nodes'], len(self.graph['nodes']))
        self.assertEqual(len(result['endings']), 5)

    def test_unknown_start_is_reported_as_value_error(self):
        graph = copy.deepcopy(self.graph)
        graph['start'] = 'missing-start'
        with self.assertRaisesRegex(ValueError, 'Unknown start node'):
            VALIDATOR.validate(graph, self.world)

    def test_dangling_choice_destination_is_reported_as_value_error(self):
        graph = copy.deepcopy(self.graph)
        graph['nodes'][0]['choices'][0][1] = 'missing-destination'
        with self.assertRaisesRegex(ValueError, 'Unknown choice destination'):
            VALIDATOR.validate(graph, self.world)


if __name__ == '__main__':
    unittest.main()

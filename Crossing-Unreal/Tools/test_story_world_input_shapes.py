import json
import unittest

from validate_story_world import ROOT, validate


class StoryWorldInputShapeTests(unittest.TestCase):
    def setUp(self):
        self.graph = json.loads((ROOT / "Design/ChapterGraph.json").read_text(encoding="utf-8"))
        self.world = (ROOT / "Docs/WORLD_PLAN.md").read_text(encoding="utf-8")

    def test_rejects_non_object_graph(self):
        with self.assertRaisesRegex(ValueError, "Graph must be an object"):
            validate([], self.world)

    def test_rejects_non_text_world(self):
        with self.assertRaisesRegex(ValueError, "World plan must be text"):
            validate(self.graph, None)

    def test_rejects_malformed_choice_destination(self):
        graph = json.loads(json.dumps(self.graph))
        node = next(n for n in graph["nodes"] if n.get("choices"))
        node["choices"][0][1] = []
        with self.assertRaisesRegex(ValueError, "Choice labels and destinations"):
            validate(graph, self.world)

    def test_rejects_malformed_choice_label(self):
        graph = json.loads(json.dumps(self.graph))
        node = next(n for n in graph["nodes"] if n.get("choices"))
        node["choices"][0][0] = None
        with self.assertRaisesRegex(ValueError, "Choice labels and destinations"):
            validate(graph, self.world)


if __name__ == "__main__":
    unittest.main()

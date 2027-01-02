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

    def test_rejects_boolean_chapter_number(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["chapter"] = True
        with self.assertRaisesRegex(ValueError, "Invalid chapter"):
            validate(graph, self.world)

    def test_rejects_float_chapter_number(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["chapter"] = 1.0
        with self.assertRaisesRegex(ValueError, "Invalid chapter"):
            validate(graph, self.world)

    def test_rejects_non_string_chapter_label(self):
        graph = json.loads(json.dumps(self.graph))
        graph["chapters"][0] = 1
        with self.assertRaisesRegex(ValueError, "Chapter labels"):
            validate(graph, self.world)

    def test_rejects_whitespace_only_node_id(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["id"] = "   "
        with self.assertRaisesRegex(ValueError, "Node IDs"):
            validate(graph, self.world)

    def test_rejects_surrounding_whitespace_in_node_id(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["id"] = " arrival "
        with self.assertRaisesRegex(ValueError, "surrounding whitespace"):
            validate(graph, self.world)

    def test_rejects_non_string_scene(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["scene"] = []
        with self.assertRaisesRegex(ValueError, "Invalid scene"):
            validate(graph, self.world)

    def test_rejects_non_boolean_ending_flag(self):
        graph = json.loads(json.dumps(self.graph))
        ending = next(node for node in graph["nodes"] if node.get("ending"))
        ending["ending"] = "true"
        with self.assertRaisesRegex(ValueError, "Invalid ending flag"):
            validate(graph, self.world)

    def test_rejects_unknown_start_node(self):
        graph = json.loads(json.dumps(self.graph))
        graph["start"] = "missing"
        with self.assertRaisesRegex(ValueError, "Invalid graph start node"):
            validate(graph, self.world)

    def test_rejects_unknown_choice_destination(self):
        graph = json.loads(json.dumps(self.graph))
        graph["nodes"][0]["choices"][0][1] = "missing"
        with self.assertRaisesRegex(ValueError, "Unknown choice destination"):
            validate(graph, self.world)

    def test_rejects_malformed_ending_labels(self):
        graph = json.loads(json.dumps(self.graph))
        graph["endingLabels"] = []
        with self.assertRaisesRegex(ValueError, "Invalid ending labels"):
            validate(graph, self.world)


if __name__ == "__main__":
    unittest.main()

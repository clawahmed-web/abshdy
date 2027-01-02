import unittest

from validate_story_world import validate


class StoryWorldInputShapeTests(unittest.TestCase):
    def setUp(self):
        self.graph = {
            "start": "arrival",
            "chapters": ["one", "two", "three", "four"],
            "endingLabels": {"end": "End"},
            "nodes": [
                {"id": "arrival", "chapter": 1, "scene": "Farm", "choices": [["go", "end"]]},
                {"id": "end", "chapter": 4, "ending": True, "choices": []},
            ],
        }
        self.world = "## Opening\n- Farm (Farm)\n\n## Deferred\n- Other (Other)\n"

    def test_rejects_non_object_graph(self):
        with self.assertRaisesRegex(ValueError, "Graph must be an object"):
            validate([], self.world)

    def test_rejects_non_text_world(self):
        with self.assertRaisesRegex(ValueError, "World plan must be text"):
            validate(self.graph, None)

    def test_rejects_malformed_choice_destination(self):
        graph = dict(self.graph)
        graph["nodes"] = [dict(n) for n in self.graph["nodes"]]
        graph["nodes"][0]["choices"] = [["go", []]]
        with self.assertRaisesRegex(ValueError, "Choice labels and destinations"):
            validate(graph, self.world)

    def test_rejects_malformed_choice_label(self):
        graph = dict(self.graph)
        graph["nodes"] = [dict(n) for n in self.graph["nodes"]]
        graph["nodes"][0]["choices"] = [[None, "end"]]
        with self.assertRaisesRegex(ValueError, "Choice labels and destinations"):
            validate(graph, self.world)


if __name__ == "__main__":
    unittest.main()

"""Malformed-data regressions for the Crossing chapter/world validator."""
import unittest

from validate_story_world import load_graph_text, validate


class StoryWorldShapeTests(unittest.TestCase):
    def test_current_user_authored_graph_matches_world_plan(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        graph = load_graph_text((root / "Design" / "ChapterGraph.json").read_text(encoding="utf-8"))
        world = (root / "Docs" / "WORLD_PLAN.md").read_text(encoding="utf-8")
        result = validate(graph, world)
        self.assertEqual(result["endings"], sorted(graph["endingLabels"]))
        self.assertGreater(result["paths"], 0)

    def test_rejects_duplicate_json_keys_at_root_and_nested_levels(self):
        for source in (
            '{"version":1,"version":2}',
            '{"nodes":[{"id":"arrival","id":"other"}]}',
            '{"meta":{"safe":true,"safe":false}}',
        ):
            with self.subTest(source=source):
                with self.assertRaisesRegex(ValueError, "Duplicate JSON object key"):
                    load_graph_text(source)

    def test_accepts_unique_json_keys(self):
        self.assertEqual(load_graph_text('{"start":"arrival","nodes":[]}'), {"start": "arrival", "nodes": []})

    def test_rejects_non_object_graph_root(self):
        with self.assertRaisesRegex(ValueError, "root must be an object"):
            validate([], "")

    def test_rejects_missing_or_empty_nodes(self):
        for graph in ({"chapters": [], "nodes": []}, {"chapters": [1, 2, 3, 4]}):
            with self.subTest(graph=graph):
                with self.assertRaises(ValueError):
                    validate(graph, "")

    def test_rejects_non_object_node(self):
        with self.assertRaisesRegex(ValueError, "Node 0 must be an object"):
            validate({"chapters": [1, 2, 3, 4], "nodes": [None]}, "")

    def test_rejects_malformed_choice_pairs_and_missing_targets(self):
        base = {"start": "arrival", "endingLabels": {"end": "End"},
                "chapters": [1, 2, 3, 4],
                "nodes": [{"id": "arrival", "chapter": 1, "scene": "CityGate",
                           "choices": [["go", "missing"]]}]}
        with self.assertRaisesRegex(ValueError, "target does not exist"):
            validate(base, "(CityGate)")
        base["nodes"][0]["choices"] = ["not-a-pair"]
        with self.assertRaisesRegex(ValueError, "must be a pair"):
            validate(base, "(CityGate)")

    def test_rejects_missing_scene_and_invalid_start(self):
        base = {"start": "missing", "endingLabels": {"end": "End"},
                "chapters": [1, 2, 3, 4],
                "nodes": [{"id": "arrival", "chapter": 1, "choices": [["go", "arrival"]]}]}
        with self.assertRaisesRegex(ValueError, "Start node does not exist"):
            validate(base, "")
        base["start"] = "arrival"
        with self.assertRaisesRegex(ValueError, "Missing scene"):
            validate(base, "")

    def test_rejects_invalid_chapter_and_choices_types(self):
        base = {"start": "arrival", "endingLabels": {"end": "End"}, "chapters": [1, 2, 3, 4], "nodes": [{"id": "arrival", "chapter": True, "choices": []}]}
        with self.assertRaisesRegex(ValueError, "chapter must be an integer"):
            validate(base, "")
        base["nodes"][0]["chapter"] = 1
        base["nodes"][0]["choices"] = {}
        with self.assertRaisesRegex(ValueError, "choices must be a list"):
            validate(base, "")


if __name__ == "__main__":
    unittest.main()

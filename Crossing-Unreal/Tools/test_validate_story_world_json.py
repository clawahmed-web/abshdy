"""Duplicate-key safety checks for the current ChapterGraph JSON loader."""
import unittest
from pathlib import Path

from validate_story_world import MAX_CHAPTER_GRAPH_BYTES, load_graph_text, validate


class ChapterGraphJsonTests(unittest.TestCase):
    def test_rejects_duplicate_keys_at_root_and_nested_depths(self):
        sources = (
            '{"version":1,"version":2}',
            '{"nodes":[{"id":"arrival","id":"other"}]}',
            '{"metadata":{"flags":{"safe":true,"safe":false}}}',
        )
        for source in sources:
            with self.subTest(source=source):
                with self.assertRaisesRegex(ValueError, "Duplicate JSON object key"):
                    load_graph_text(source)

    def test_rejects_non_object_json_roots(self):
        for source in ("null", "[]", '"chapter-graph"', "1", "true"):
            with self.subTest(source=source):
                with self.assertRaisesRegex(ValueError, "ChapterGraph JSON root must be an object"):
                    load_graph_text(source)

    def test_validate_rejects_malformed_graph_document_shapes(self):
        base = {
            "version": 1,
            "start": "arrival",
            "chapters": [],
            "endingLabels": {},
            "nodes": [{
                "id": "arrival",
                "chapter": 1,
                "scene": "CityGate",
                "choices": [["finish", "ending"]],
            }],
        }
        cases = (
            ("nodes must be an array", {"nodes": "not-an-array"}),
            ("nodes[0] must be an object", {"nodes": ["not-an-object"]}),
            ("nodes[0].chapter must be an integer", {"nodes": [{
                "id": "arrival", "chapter": "1", "scene": "CityGate", "choices": []
            }]}),
            ("nodes[0].choices must be an array", {"nodes": [{
                "id": "arrival", "chapter": 1, "scene": "CityGate", "choices": "finish"
            }]}),
            ("nodes[0].scene must be a non-empty string", {"nodes": [{
                "id": "arrival", "chapter": 1, "scene": None, "choices": []
            }]}),
            ("nodes[0].choices[0] must contain non-empty string key and destination", {"nodes": [{
                "id": "arrival", "chapter": 1, "scene": "CityGate", "choices": [["finish", None]]
            }]}),
        )
        for expected, replacement in cases:
            graph = dict(base)
            graph.update(replacement)
            with self.subTest(expected=expected):
                with self.assertRaisesRegex(ValueError, expected.replace("[", r"\\[").replace("]", r"\\]")):
                    validate(graph, "")

    def test_accepts_unique_keys(self):
        self.assertEqual(load_graph_text('{"start":"arrival","nodes":[]}'),
                         {"start": "arrival", "nodes": []})

    def test_rejects_nonstandard_json_numeric_constants(self):
        for source in ('{"value":NaN}', '{"value":Infinity}', '{"value":-Infinity}'):
            with self.subTest(source=source):
                with self.assertRaisesRegex(ValueError, "Non-standard JSON numeric constant"):
                    load_graph_text(source)

    def test_enforces_utf8_byte_limit_at_exact_boundary(self):
        valid_json = '{"ok":true}'
        exact_limit = valid_json + " " * (
            MAX_CHAPTER_GRAPH_BYTES - len(valid_json.encode("utf-8"))
        )
        self.assertEqual(len(exact_limit.encode("utf-8")), MAX_CHAPTER_GRAPH_BYTES)
        self.assertEqual(load_graph_text(exact_limit), {"ok": True})
        with self.assertRaisesRegex(ValueError, "exceeds the 1000000-byte limit"):
            load_graph_text(exact_limit + " ")

    def test_counts_multibyte_utf8_characters_toward_byte_limit(self):
        prefix = '{"label":"'
        suffix = '"}'
        remaining = MAX_CHAPTER_GRAPH_BYTES - len((prefix + suffix).encode("utf-8"))
        self.assertEqual(remaining % 2, 0)
        exact_limit = prefix + "é" * (remaining // 2) + suffix
        self.assertEqual(len(exact_limit.encode("utf-8")), MAX_CHAPTER_GRAPH_BYTES)
        self.assertEqual(load_graph_text(exact_limit), {"label": "é" * (remaining // 2)})
        with self.assertRaisesRegex(ValueError, "exceeds the 1000000-byte limit"):
            load_graph_text(exact_limit + " ")

    def test_rejects_text_with_unpaired_unicode_surrogate(self):
        source = '{"label":"' + chr(0xD800) + '"}'
        with self.assertRaisesRegex(ValueError, "not valid UTF-8 text"):
            load_graph_text(source)

    def test_rejects_non_text_loader_input(self):
        for source in (None, b'{"ok":true}', 123):
            with self.subTest(source_type=type(source).__name__):
                with self.assertRaisesRegex(ValueError, "must be text"):
                    load_graph_text(source)

    def test_rejects_excessively_nested_json_as_validation_error(self):
        source = "[" * 10000 + "0" + "]" * 10000
        with self.assertRaisesRegex(ValueError, "JSON nesting exceeds the supported limit"):
            load_graph_text(source)

    def test_existing_chapter_graph_still_parses_and_validates(self):
        root = Path(__file__).resolve().parents[1]
        graph = load_graph_text((root / "Design" / "ChapterGraph.json").read_text(encoding="utf-8"))
        world = (root / "Docs" / "WORLD_PLAN.md").read_text(encoding="utf-8")
        result = validate(graph, world)
        self.assertEqual(result["endings"], sorted(graph["endingLabels"]))
        self.assertGreater(result["paths"], 0)
        self.assertEqual(result["planned_locations"], 69)


if __name__ == "__main__":
    unittest.main()

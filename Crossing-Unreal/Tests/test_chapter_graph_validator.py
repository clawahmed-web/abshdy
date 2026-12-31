import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "Tools"))
from validate_chapter_graph import validate_graph


VALID = {
    "version": 1,
    "start": "start",
    "chapters": ["Opening", "Ending"],
    "endingLabels": {"finish": "Finish"},
    "nodes": [
        {"id": "start", "chapter": 1, "choices": [["continue", "finish"]]},
        {"id": "finish", "chapter": 2, "ending": True, "choices": []},
    ],
}


class ChapterGraphValidationTests(unittest.TestCase):
    def test_valid_graph_reports_counts(self):
        self.assertEqual(
            validate_graph(VALID),
            {"nodeCount": 2, "edgeCount": 1, "endingCount": 1, "reachableCount": 2},
        )

    def test_duplicate_node_ids_rejected(self):
        graph = {**VALID, "nodes": VALID["nodes"] + [dict(VALID["nodes"][0])]}
        with self.assertRaisesRegex(ValueError, "node IDs"):
            validate_graph(graph)

    def test_unknown_target_rejected(self):
        graph = {**VALID, "nodes": [dict(VALID["nodes"][0], choices=[["go", "missing"]]), VALID["nodes"][1]]}
        with self.assertRaisesRegex(ValueError, "unknown choice target"):
            validate_graph(graph)

    def test_unreachable_node_rejected(self):
        graph = {**VALID, "nodes": VALID["nodes"] + [{"id": "orphan", "chapter": 1, "choices": []}]}
        with self.assertRaisesRegex(ValueError, "unreachable nodes"):
            validate_graph(graph)

    def test_ending_with_outgoing_choice_rejected(self):
        graph = {**VALID, "nodes": [VALID["nodes"][0], dict(VALID["nodes"][1], choices=[["again", "start"]])]}
        with self.assertRaisesRegex(ValueError, "cannot contain outgoing"):
            validate_graph(graph)

    def test_ending_labels_must_match_ending_nodes(self):
        graph = {**VALID, "endingLabels": {"other": "Other"}}
        with self.assertRaisesRegex(ValueError, "exactly match"):
            validate_graph(graph)


if __name__ == "__main__":
    unittest.main()

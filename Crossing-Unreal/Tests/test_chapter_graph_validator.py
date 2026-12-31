import sys
import unittest
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1] / "Tools"
sys.path.insert(0, str(TOOLS))
from validate_chapter_graph import GraphValidationError, validate_graph


def graph():
    return {
        "version": 1,
        "start": "arrival",
        "endingLabels": {"unity": "Unity"},
        "nodes": [
            {"id": "arrival", "chapter": 1, "scene": "CityGate", "choices": [["enter", "unity"]]},
            {"id": "unity", "chapter": 4, "ending": True, "choices": []},
        ],
    }


class ChapterGraphValidatorTests(unittest.TestCase):
    def test_valid_graph(self):
        validate_graph(graph())

    def test_missing_start(self):
        value = graph()
        value["start"] = "missing"
        with self.assertRaises(GraphValidationError):
            validate_graph(value)

    def test_duplicate_node_id(self):
        value = graph()
        value["nodes"].append(dict(value["nodes"][0]))
        with self.assertRaises(GraphValidationError):
            validate_graph(value)

    def test_missing_choice_target(self):
        value = graph()
        value["nodes"][0]["choices"] = [["go", "missing"]]
        with self.assertRaises(GraphValidationError):
            validate_graph(value)

    def test_ending_cannot_have_choices(self):
        value = graph()
        value["nodes"][1]["choices"] = [["again", "arrival"]]
        with self.assertRaises(GraphValidationError):
            validate_graph(value)

    def test_ending_labels_must_match(self):
        value = graph()
        value["endingLabels"]["other"] = "Other"
        with self.assertRaises(GraphValidationError):
            validate_graph(value)

    def test_chapter_outside_approved_range(self):
        value = graph()
        value["nodes"][0]["chapter"] = 5
        with self.assertRaises(GraphValidationError):
            validate_graph(value)


if __name__ == "__main__":
    unittest.main()

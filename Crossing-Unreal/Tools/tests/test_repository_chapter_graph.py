import json
import unittest
from pathlib import Path

from test_chapter_graph_validator import VALIDATOR


class RepositoryChapterGraphTests(unittest.TestCase):
    def test_committed_chapter_graph_is_structurally_valid(self):
        graph_path = Path(__file__).parents[2] / "Design" / "ChapterGraph.json"
        graph = json.loads(graph_path.read_text(encoding="utf-8"))
        self.assertEqual(VALIDATOR.validate(graph), [])


if __name__ == "__main__":
    unittest.main()

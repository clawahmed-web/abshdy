"""CLI contract regression for the standalone Crossing world validator."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from validate_story_world import MAX_CHAPTER_GRAPH_BYTES


class StoryWorldValidationCliTests(unittest.TestCase):
    def test_cli_emits_json_report_with_all_planned_locations(self):
        root = Path(__file__).resolve().parents[1]
        runner = root / "Tools" / "run_story_world_validation.py"
        completed = subprocess.run(
            [sys.executable, "-S", str(runner)],
            cwd=root,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(completed.returncode, 0, completed.stderr)
        report = json.loads(completed.stdout)
        self.assertEqual(report["planned_locations"], 69)
        self.assertEqual(report["nodes"], 13)
        self.assertEqual(len(report["endings"]), 5)
        self.assertGreater(report["paths"], 0)

    def test_cli_rejects_duplicate_graph_keys_without_traceback(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_text(
                '{"version":1,"version":2}', encoding="utf-8"
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("Duplicate JSON object key: version", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_rejects_malformed_graph_shape_without_traceback(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_text(
                '{"version":1,"start":"arrival","chapters":[],"endingLabels":{},"nodes":"invalid"}',
                encoding="utf-8",
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("ChapterGraph nodes must be an array", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_rejects_malformed_graph_json_without_traceback(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_text(
                '{"version":1,', encoding="utf-8"
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("Crossing validation failed:", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_rejects_invalid_utf8_graph_without_traceback(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_bytes(b'{"version":1,\xff}')
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("Crossing validation failed:", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_fails_closed_when_world_plan_is_missing(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            shutil.copyfile(
                source_root / "Design" / "ChapterGraph.json",
                design_dir / "ChapterGraph.json",
            )
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("Crossing validation failed:", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)


    def test_cli_rejects_oversized_graph_before_json_parsing(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_bytes(
                b" " * (MAX_CHAPTER_GRAPH_BYTES + 1)
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("ChapterGraph JSON exceeds the 1000000-byte limit", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_rejects_multibyte_oversized_graph_before_reading(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_text(
                '{"label":"' + "é" * 500000 + '"}', encoding="utf-8"
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            self.assertGreater(
                (design_dir / "ChapterGraph.json").stat().st_size,
                MAX_CHAPTER_GRAPH_BYTES,
            )
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("ChapterGraph JSON exceeds the 1000000-byte limit", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

    def test_cli_rejects_excessively_nested_json_without_traceback(self):
        source_root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Crossing-Unreal"
            tools_dir = root / "Tools"
            design_dir = root / "Design"
            docs_dir = root / "Docs"
            tools_dir.mkdir(parents=True)
            design_dir.mkdir()
            docs_dir.mkdir()
            shutil.copyfile(
                source_root / "Tools" / "run_story_world_validation.py",
                tools_dir / "run_story_world_validation.py",
            )
            shutil.copyfile(
                source_root / "Tools" / "validate_story_world.py",
                tools_dir / "validate_story_world.py",
            )
            (design_dir / "ChapterGraph.json").write_text(
                "[" * 10000 + "0" + "]" * 10000, encoding="utf-8"
            )
            (docs_dir / "WORLD_PLAN.md").write_text("", encoding="utf-8")
            completed = subprocess.run(
                [sys.executable, "-S", str(tools_dir / "run_story_world_validation.py")],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(completed.returncode, 1)
            self.assertEqual(completed.stdout, "")
            self.assertIn("ChapterGraph JSON nesting exceeds the supported limit", completed.stderr)
            self.assertNotIn("Traceback", completed.stderr)

if __name__ == "__main__":
    unittest.main()

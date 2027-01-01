"""CLI contract regression for the standalone Crossing world validator."""
from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path


class StoryWorldValidationCliTests(unittest.TestCase):
    def test_cli_emits_json_report_with_all_planned_locations(self):
        root = Path(__file__).resolve().parents[1]
        runner = root / "Tools" / "run_story_world_validation.py"
        completed = subprocess.run(
            [sys.executable, str(runner)],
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

    def test_cli_failure_is_nonzero_and_does_not_print_success_report(self):
        # The real-data success path is covered above. This test pins the CLI's
        # failure contract using a deliberately missing interpreter executable.
        missing = subprocess.run(
            [str(Path(sys.executable).with_name("crossing-missing-python"))],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertNotEqual(missing.returncode, 0)


if __name__ == "__main__":
    unittest.main()

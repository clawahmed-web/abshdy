"""Regression for consistent single-observation CLI reporting."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import audit_opening_map_prerequisites as preflight

class OpeningMapCliObservationTests(unittest.TestCase):
    def test_cli_uses_one_audit_snapshot_for_json_and_exit_code(self):
        expected = {
            "ready_for_map_command": False,
            "launch_performed": False,
            "map_created": False,
            "checks": {"editor": {"path": "engine/UnrealEditor.exe", "present": False}},
        }
        output = io.StringIO()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch.object(preflight, "audit", return_value=expected) as audit_mock:
                with redirect_stdout(output):
                    code = preflight.main([
                        "--project-root", str(root / "project"),
                        "--engine-root", str(root / "engine"),
                    ])
        self.assertEqual(code, 2)
        self.assertEqual(audit_mock.call_count, 1)
        self.assertIn('"ready_for_map_command": false', output.getvalue())
        self.assertIn('"launch_performed": false', output.getvalue())
        self.assertIn('"map_created": false', output.getvalue())

if __name__ == "__main__":
    unittest.main()

"""Regression tests for OpeningDemo preflight reporting and safe file checks."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import audit_opening_map_prerequisites as preflight

class OpeningMapPreflightTests(unittest.TestCase):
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
        self.assertEqual(json.loads(output.getvalue()), expected)

    def test_symlinked_prerequisite_is_not_reported_as_present(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "project"
            engine = root / "engine"
            target = root / "outside.uproject"
            project.mkdir()
            engine.mkdir()
            target.write_text("fixture", encoding="utf-8")
            link = project / "Crossing.uproject"
            try:
                link.symlink_to(target)
            except (OSError, NotImplementedError):
                self.skipTest("symlink creation is unavailable on this host")
            result = preflight.audit(project, engine)
            self.assertFalse(result["checks"]["project_descriptor"]["present"])
            self.assertFalse(result["ready_for_map_command"])

if __name__ == "__main__":
    unittest.main()

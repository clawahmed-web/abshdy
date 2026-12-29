from pathlib import Path
import tempfile
import unittest
from audit_opening_map_prerequisites import audit

class OpeningMapPrerequisiteTests(unittest.TestCase):
    def test_missing_engine_is_not_ready(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "project"
            engine = Path(tmp) / "engine"
            root.mkdir()
            (root / "Crossing.uproject").write_text("{}", encoding="utf-8")
            (root / "Tools").mkdir()
            (root / "Tools" / "create_opening_map.py").write_text("# fixture", encoding="utf-8")
            result = audit(root, engine)
            self.assertFalse(result["ready_for_map_command"])
            self.assertFalse(result["launch_performed"])
            self.assertFalse(result["map_created"])

    def test_complete_prerequisites_are_reported_without_launch(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "project"
            engine = Path(tmp) / "engine"
            (root / "Tools").mkdir(parents=True)
            (root / "Crossing.uproject").write_text("{}", encoding="utf-8")
            (root / "Tools" / "create_opening_map.py").write_text("# fixture", encoding="utf-8")
            for relative in (
                "Engine/Binaries/Win64/UnrealEditor.exe",
                "Engine/Binaries/Win64/UnrealEditor-Cmd.exe",
                "Engine/Build/BatchFiles/Build.bat",
            ):
                path = engine / relative
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(b"fixture")
            result = audit(root, engine)
            self.assertTrue(result["ready_for_map_command"])
            self.assertFalse(result["launch_performed"])
            self.assertFalse(result["map_created"])

    def test_missing_project_script_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "project"
            engine = Path(tmp) / "engine"
            root.mkdir()
            result = audit(root, engine)
            self.assertFalse(result["checks"]["project_descriptor"]["present"])
            self.assertFalse(result["checks"]["map_script"]["present"])

if __name__ == "__main__":
    unittest.main()

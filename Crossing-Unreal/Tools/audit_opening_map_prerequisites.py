"""Read-only preflight for OpeningDemo map generation prerequisites."""
from __future__ import annotations
import argparse
import json
from pathlib import Path

def audit(project_root: Path, engine_root: Path) -> dict:
    checks = {
        "project_descriptor": project_root / "Crossing.uproject",
        "map_script": project_root / "Tools" / "create_opening_map.py",
        "editor": engine_root / "Engine" / "Binaries" / "Win64" / "UnrealEditor.exe",
        "editor_cmd": engine_root / "Engine" / "Binaries" / "Win64" / "UnrealEditor-Cmd.exe",
        "build_tool": engine_root / "Engine" / "Build" / "BatchFiles" / "Build.bat",
    }
    results = {
        name: {"path": str(path), "present": path.is_file() and not path.is_symlink()}
        for name, path in checks.items()
    }
    return {
        "ready_for_map_command": all(item["present"] for item in results.values()),
        "launch_performed": False,
        "map_created": False,
        "checks": results,
    }

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", type=Path, required=True)
    parser.add_argument("--engine-root", type=Path, required=True)
    args = parser.parse_args(argv)
    result = audit(args.project_root, args.engine_root)
    print(json.dumps(result, indent=2))
    return 0 if result["ready_for_map_command"] else 2

if __name__ == "__main__":
    raise SystemExit(main())

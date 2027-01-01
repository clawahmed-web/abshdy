# Crossing validator CLI checkpoint

- Scope: `Crossing-Unreal/` only.
- Branch: `work/crossing-validator-cli-20270101`
- Runner commit: `90e67d775007039c13eeea319612180e8ff17794`
- Added `Tools/run_story_world_validation.py`, a deterministic command-line gate that loads the existing ChapterGraph with duplicate-key rejection, runs the existing world validator, and requires exactly 69 planned locations.
- Run from repository root: `python Crossing-Unreal/Tools/run_story_world_validation.py`.
- The script has not been executed in this managed run; no passing result is claimed.
- GitHub Actions cannot discover a workflow stored below `Crossing-Unreal/.github/workflows/`; moving it to repository-root `.github/workflows/` would violate the project task's folder-only boundary. Use the CLI directly or a workflow_dispatch defined at repository root only if that scope restriction is later changed.
- No story text, dialogue, choices, or campaign events were authored or changed. No Unreal build, PIE, EXE, APK, or playable-level claim.
- Next: execute the CLI and unittest on this exact branch HEAD; record actual output, then fix any validator failure before gameplay-source work.

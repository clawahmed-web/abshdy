# OpeningDemo preflight symlink prerequisite hardening — 2026-12-30

Branch: `work/crossing-preflight-reject-symlink-prereqs-20261230`
Parent: `84221e2c18ff3131e1bc5afdb31e82e0a81ff5e7` (PR #60 head).

## Change
The read-only prerequisite audit now reports a required file as present only when it is a regular file and is not itself a symbolic link. This prevents a link to an unrelated external file from satisfying the project/engine prerequisite gate. The audit remains read-only and never launches Unreal or creates a map.

## Verification
The exact source and test contents committed in this branch were reproduced in an isolated Python 3.13 test harness. Two tests passed:
- CLI uses one audit snapshot for JSON and exit code.
- Symlinked project descriptor is not reported as present.

This was an isolated source-level run, not a repository checkout or GitHub Actions run. Windows-specific symlink behavior and the full Crossing tool suite remain pending. UnrealEditor, UnrealEditor-Cmd, map generation, PIE, and packaging were not run.

## Resume
Run the full `Crossing-Unreal/Tools/tests` suite on this branch. Then run preflight on the intended Windows UE5.9 host and inspect each real prerequisite. Only run map creation after all prerequisites pass. Validate OpeningDemo.umap, PlayerStart, GameMode and PIE before claiming a playable demo.

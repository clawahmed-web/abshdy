# OpeningDemo preflight symlink prerequisite hardening — 2026-12-30

Branch: `work/crossing-preflight-reject-symlink-prereqs-20261230`
Parent: `84221e2c18ff3131e1bc5afdb31e82e0a81ff5e7` (PR #60 head).

## Change
The read-only prerequisite audit reports a required file as present only when it is a regular file and is not itself a symbolic link. This prevents a link to an unrelated external file from satisfying the project/engine prerequisite gate. The audit remains read-only and never launches Unreal or creates a map.

## Verification
The exact source and test contents previously reproduced in an isolated Python 3.13 harness passed two focused tests:
- CLI uses one audit snapshot for JSON and exit code.
- Symlinked project descriptor is not reported as present.

This was an isolated source-level run, not a repository checkout or GitHub Actions run. On 2026-12-30 07:08 Africa/Cairo, GitHub Actions lookup for commit `78efaa67c17577c7188d0ad9ec315d55abec4fe5` returned no pull_request workflow runs, and combined status returned no status entries. No new test execution is claimed in this review.

Windows-specific symlink behavior and the full Crossing tool suite remain pending. UnrealEditor, UnrealEditor-Cmd, map generation, PIE and packaging were not run.

## Resume
1. Run the full `Crossing-Unreal/Tools/tests` suite on the exact branch head.
2. Record the exact SHA and raw test result.
3. Run preflight on the intended Windows UE5.9 host and inspect each real prerequisite.
4. Only run map creation after all prerequisites pass.
5. Validate OpeningDemo.umap, PlayerStart, GameMode and PIE before claiming a playable demo.

## Scope
All changes and future work in this handoff are limited to `Crossing-Unreal/`. The user remains the author of story scenes, dialogue and events; do not create narrative content without explicit request.

# Crossing opening evidence handoff — 2026-12-31 01:13 Africa/Cairo

## Current evidence
- PR #62 is open and targets `crossing-unreal`.
- Its current description says `Crossing-Unreal/Tools/run_campaign_opening_validation.ps1` is part of the PR and describes seven campaign-validator regression cases.
- This differs from the older work-branch handoff that said the runner was absent on `crossing-unreal`. The PR description and the fetched branch snapshot are not sufficient to prove the exact current base-branch tree; recheck the PR head and tree before execution.
- `Crossing-Unreal/PROGRESS.md` records 0/100 fully accepted patches and explicitly leaves UE compile, map generation, PIE, Windows/Android builds and final character acceptance pending.
- `Docs/PATCH_PLAN_100.md` is an acceptance plan, not proof of completed runtime features.

## Resume
1. Fetch PR #62 head SHA and inspect its changed-file list and base SHA.
2. Fetch the exact runner and tests from that SHA; do not infer their presence from PR prose.
3. Execute the standard-library campaign tests only if the exact source is available in a runnable checkout; record command and exit code.
4. Run PowerShell 5.1/7 on Windows separately.
5. Keep Khaled's visual approval false until the pinned Blender outputs are inspected; no UE5.9 compile/PIE claim without evidence.

All changes in this handoff are under `Crossing-Unreal/`. No story scenes, dialogue or outcomes were authored. No map, EXE or APK is claimed.

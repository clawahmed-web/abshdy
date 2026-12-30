# Opening Demo handoff — 2026-12-31 00:13 UTC

## Scope and source of truth
This checkpoint is on work/crossing-opening-evidence-20261231-0013, created from crossing-unreal. All changes in this branch are under Crossing-Unreal/.

Reviewed on crossing-unreal:
- AGENTS.md (blob b01198be463994236378859c46eebeaffb96f219)
- Docs/CAMPAIGN_V2.md (blob 3325fd30c107b0be432c8ba3e1484fced9110e2e)
- Docs/WORLD_PLAN.md (blob 89bc674ffe269efbe3fbf48b5c5caa203208b53e)
- Design/ChapterGraph.json (blob 423265830e42071fd34f171f9a4e1ef959b98864)
- Design/CampaignOpening.json (blob 09882a646fb2f212d5be516105832f86a6011291)
- Docs/BATCH_004.md and Docs/BATCH_005.md
- Docs/OPENING_DEMO.md and PROGRESS.md

## Important correction
The previously referenced Tools/run_campaign_opening_validation.ps1 was NOT FOUND on crossing-unreal. Do not claim it is part of this branch. Earlier reports refer to a different work branch and must not be treated as source evidence for crossing-unreal.

## Current actual state
- Campaign V2 is the canonical opening direction; the old four-chapter market graph remains a prototype.
- CampaignOpening.json is an approved outline, not integrated runtime scenes.
- OPENING_DEMO.md describes a source prototype and explicitly says map generation, Unreal runtime and PIE are untested.
- WORLD_PLAN.md lists planned locations; no level assets are created.
- PROGRESS.md records substantial Khaled Blender/FBX technical pipeline work and visual rejection of the current candidate (hair silhouette and torso/sleeve defects). Keep approved=false; do not promote it to the game.
- No claim of a saved playable map, UE compile, PIE, EXE or APK.

## Resume order
1. Reconcile current branch/PR HEAD and identify the actual existing opening-map generator and validation scripts by listing the repository tree; do not assume the absent runner.
2. Run only available standard-library data validators on the exact checked-out SHA and record command/exit code.
3. Inspect the opening-map generator source and make a focused safety/consistency correction if supported by tests.
4. Continue the Khaled visual correction only through the pinned Blender CI pipeline; visually inspect all eight outputs and keep approval false until accepted.
5. UE5.9 compile and PIE remain separate gates.

No story scenes, dialogue or outcomes were authored in this checkpoint.

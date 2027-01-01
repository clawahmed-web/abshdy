# Crossing opening evidence handoff — 2027-01-01

## Scope
Repository: `clawahmed-web/abshdy`
Allowed project area: `Crossing-Unreal/` only.
Branch base: `work/crossing-opening-checkpoint-20270101`.

Crossing remains an independent Unreal game. The user is the story author: do not add scenes, dialogue, plot events, or character motivations without an explicit request.

## Current checkpoint
The prior opening checkpoint identifies the need to map the previously observed Windows preview to an exact source SHA before treating it as reproducible evidence. The current branch must be rechecked before any runtime claim.

## Next bounded work
1. Re-read AGENTS.md, PROGRESS.md, Docs/PATCH_PLAN_100.md, Docs/WORLD_PLAN.md, Docs/CAMPAIGN_V2.md, Design/ChapterGraph.json and the latest handoff at this branch.
2. Inspect the existing opening-demo preflight and validators; choose a missing data-integrity regression that does not duplicate JSON depth, UTF-8, duplicate-key, root-shape, or existing CLI failure coverage.
3. Keep any change inside Crossing-Unreal/. Use Python/PowerShell data tooling if Unreal Engine 5.9 or approved assets are unavailable.
4. Run the relevant validator tests on the exact implementation SHA and capture CI evidence.
5. Treat Windows gameplay, PIE, packaging, and visual checks as NOT RUN unless their logs and artifacts prove otherwise.

## Not claimed
No Unreal build, EXE/APK, playable level, Blender run, or new visual QA is claimed here.

## Resume
First resolve the exact SHA for the previously observed Windows preview and inspect current branch/CI. Preserve the user's authorship and do not touch Abshdy assistant or BATMAN files.

# Crossing opening demo continuation handoff — 2027-01-01

## Scope and source of truth
- Repository: `clawahmed-web/abshdy`
- Worktree scope: `Crossing-Unreal/` only.
- Source branch: `crossing-unreal`; this documentation-only continuation branch was created from that ref.
- Preserve the user's authorship: do not add story scenes, dialogue, plot events, or choices without an explicit request.
- Follow `AGENTS.md`, `Docs/CAMPAIGN_V2.md`, `Design/CampaignOpening.json`, and `Design/DimensionCampaign.json`. The legacy four-chapter `Design/ChapterGraph.json` is a preserved prototype, not the canonical new opening.

## Verified state from the branch
- `Docs/WORLD_PLAN.md` defines 69 planned locations; it explicitly states that no level assets are created and lists deferred locations that must remain deferred.
- `Docs/CAMPAIGN_V2.md` prioritizes a visual farm/canal/desert/city-wall opening and requires saved Unreal maps and real rigged characters before screenshots are described as gameplay.
- `PROGRESS.md` records a user-provided Windows UE5.9 Development game-window screenshot showing the opening farm stage, placeholder player, minimap, quest/choice HUD and checkpoint status. It does not establish a precise running commit, full route acceptance, or packaged EXE/APK.
- The latest character review notes keep the candidate unapproved: torso coverage and hair silhouette remain visually defective. Do not promote/import it into the game.

## Work in this handoff
Documentation checkpoint only. No C++/Python/PowerShell source, story content, assets, or Unreal project files changed. No Unreal build, PIE, Blender, or Windows runtime test was run in this cycle.

## Next executable package
1. Establish the exact source SHA of the user's last confirmed OpeningDemo Windows build before changing runtime code; the screenshot record does not identify it.
2. Preserve that build as rollback baseline.
3. Add/execute a narrowly scoped keyboard/mouse movement + camera + canal/home route + F5/F9 save/restore acceptance test on Windows UE5.9.
4. Record the exact source SHA, UE version, build log, map path, test steps, and evidence. Do not infer success from source checks.
5. Continue Khaled art correction separately: replace the cap-like hair candidate and improve torso/sleeve coverage, regenerate all eight review views, inspect them, and keep `approved=false` until visually accepted.
6. Do not write new narrative content. Use only author-approved story data already in the repository.

## Acceptance boundaries
- Existing source-only and standalone C++ tests are not UE compilation or gameplay acceptance.
- No EXE/APK, new playable level, final human character, or complete campaign claim is made here.
- Windows first; Android remains later.

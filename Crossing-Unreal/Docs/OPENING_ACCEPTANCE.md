# Opening playable acceptance — P010/P020/P030/P050/P090/P091/P092/P096 (partial)

## New engine tests

- Crossing.Opening.CheckpointIO calls the production checkpoint reader/writer with an explicit unique fixture path under Saved/Automation. It checks all nine historical/current formats, migration defaults, water/consumption consistency, environment state, V9 write/read and temporary-file move, malformed route/fields, invalid write rejection and no partial stage/energy mutation on rejected reads.
- Crossing.Opening.Playable loads the actual saved OpeningDemo map and starts PIE in a fresh editor. It checks the opening GameMode, possessed Khaled, registered body mesh components, camera/spring arm, HUD, new game, floor collision traces at the authored floor height, modal movement locks and restore, Traveller, GuardWest, GuardEast, King, Yamen, and old-cell NPC removal. It exercises the home, royal-status and escape-pending endpoints and checkpoint restore. The companion AcceptanceRoutes test below covers the remaining two endpoints. Objective positioning uses test-only teleportation, not real keyboard input. This checks presence and registration, not rendered pixel visibility, art quality, or manual movement reachability. PIE has a bounded smoke-command deadline.
- Crossing.Opening.AcceptanceRoutes adds the coronation and stay-pending routes, actual inventory water consumption and duplicate-consumption rejection, cell removal by generated-object tag, Pawn-channel floor blocking and capsule collision-response assertions, map/setting modal recovery, restored item state and New Game reset. Both PIE tests reset only the unique isolated automation save directory before launch, so test order cannot contaminate checkpoints. Both use test-only objective teleportation and component-level visibility assertions; neither verifies rendered pixels or physical input.
- Test-Windows.ps1 requires OpeningDemo.umap, uses -CrossingOpeningAutomation and a fresh report directory. Opening checkpoint and preference files are isolated under Saved/Automation/Opening-<GUID> in this developer automation mode, and graphics preferences are not applied or persisted by the opening during that run. Normal opening paths and V9 format remain unchanged. The direct checkpoint test uses its own fixture folder. Test artifacts are retained for diagnosis. Do not run this against an unsaved editor session.
- The report gate requires all three named tests exactly once, with Success states and zero errors; rejects missing, duplicate, skipped, failed, or incomplete tests. It also rejects a report containing only the old story tests. Editor-only UnrealEd dependency is guarded by Target.bBuildEditor.

## Executed here (2026-12-15)

- Re-ran all 22 existing independent C++17 suites using the exact 22 test files, 20 policy headers and runner verified against GitHub blob hashes at baseline 63c22a34fd5d5bf1cb5270e63527ae4edbefee0c. Result 22/22 passed, including 80 complete route variants and 416 combined policy checkpoint codec roundtrips.
- Executed Python unittest for the new report gate: 8/8 test methods passed (including invalid report subcases); uploaded exact tested blobs cc11aa3efbdd95b35ee8b2868958693252f09a0f and e36bf2778cd7fcb494a7c063410f42a7f5cd1303 verified.
- The earlier 19 source-wiring checks cover the baseline automation additions. A subsequent complete standalone rerun passed 22/22. The extended report gate (Tools/verify_ue_report.py), reusing the baseline validator, passed 10/10 Python unittest methods, including real CLI exit codes, all required test omissions, unsuccessful results and incomplete summary counters. Exact uploaded blobs matched the locally tested versions (7b8dc024e5df20861a747d2278b0cc03f734d5cf and f044c648c5f6bee379d5e03db7dc4c459df6907f). Baseline validator blob matched cc11aa3efbdd95b35ee8b2868958693252f09a0f.
- Unreal Engine and PowerShell are not available here. The new UE tests and PowerShell runner have not been compiled/executed in Unreal. No engine pass, screenshot, FPS measurement, packaged EXE or full patch acceptance claimed.

## Run on the Windows UE5.9 workstation

From Crossing-Unreal in Visual Studio Developer PowerShell, with Python 3.9+ and a standalone compiler available:

```powershell
$UE = 'D:\Epic\UE_5.9' # adjust to actual path
.\Tools\Build-Windows.ps1 -EngineRoot $UE -CreateOpeningMap
.\Tools\Test-Windows.ps1 -EngineRoot $UE -Render
```

Close any editor left open by the map-generation script before running tests. An existing OpeningDemo map is not overwritten; verify World Settings use CrossingOpeningGameMode. The default test mode is NullRHI; -Render requests normal rendering but does not automatically judge visuals. Reports are under Saved/Automation/Crossing-<timestamp>, logs under Saved/Logs. Check index.json for Crossing.Opening.CheckpointIO, Crossing.Opening.Playable and Crossing.Opening.AcceptanceRoutes. The UE test command line requires the isolation flag even when launched manually.

## Manual acceptance before packaging

| Gate | Evidence required |
|---|---|
| Startup | OpeningDemo launches, New Game and Continue work, not the legacy market |
| Visual | Khaled visible from third-person camera; actual farm/canal/desert/gate/court/prison visible; correct lighting, readable prompts and NPC models |
| Movement | Walk/run/jump with keyboard and gamepad; no falling through floor; camera controls and modal recovery; optional authored traversal |
| Story | Check all five existing endpoints, optional dialogue, needs/inventory/environment persistence and choices; no story changes |
| Save | Test V9 restore, older checkpoint migrations, repeated New Game, F9, reload with real game save backed up |
| Audio and UI | Check audio asset availability, subtitle display, menus, touch and controller layout |
| Packaging | After automation and manual checks, run Build-Windows.ps1 -EngineRoot $UE -Package, launch actual Crossing.exe and verify startup and both branches |
| Performance | Record frame time, RAM/VRAM and visible issues on target hardware; Android separately |

Do not mark the full plan complete based on standalone tests or fixture report acceptance. This is acceptance of the provisional opening only, not the full 20-dimension campaign.

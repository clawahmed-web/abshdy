# Windows opening verification and packaging — P089–P096 (partial)

## Verified on 2026-12-15

- Ran all 22 standalone C++17 policy suites using g++ 14.2.0, -Wall -Wextra -Werror and assertions enabled. All 22 passed. Local inputs were copied from the actual GitHub source and their Git blob hashes matched the repository. The new integrated regression covers 80 variants across the five existing opening endpoints, 416 combined needs/inventory/environment checkpoint codec roundtrips, and valid stage/cell transitions. No new story branches were added.
- Exact runner report: Docs/STANDALONE_REGRESSION_2026-12-15.json (Git blob 9ce8b311bc62b86c9b2f8d52e5ba4f0583e0538e). The runner's full mode rejects missing suites, compile failures and assertion failures; it also supports explicitly partial runs.
- Additional static checks over GitHub source: 20 action binding declarations matched configuration; 9 legacy input handlers were isolated from the opening, both target files retained V8/Unreal5_9, F9 restore priority checked; the preserved legacy graph matched 13 native nodes, 24 routes and 5 endings. This was a separate static check, not an execution of the full existing check_release.py.
- Fixed opening modal handling: explicitly use base PlayerController for the opening, F9 restore has priority in all menus, plain map closes using M/Escape/gamepad B and blocks fallthrough, D-pad Down no longer switches away from history/plain map, camera reset/zoom are gated while movement is locked, main choices cannot interrupt the active practice arena. Explicit float conversion in the orb motion math removes a potential mixed-type overload ambiguity. These source changes still require UE compile/PIE validation. Save V9 format is unchanged.

## Windows local build

Use a Visual Studio Developer PowerShell with UE 5.9, C++ toolchain/Windows SDK, and Python 3.9+ installed. From the Crossing-Unreal folder of the crossing-unreal checkout:

```powershell
$UE = 'D:\Epic\UE_5.9' # replace with installed engine root
python .\Tools\run_regression.py
.\Tools\Build-Windows.ps1 -EngineRoot $UE -DryRun -Package
.\Tools\Build-Windows.ps1 -EngineRoot $UE -CreateOpeningMap
```

If a map exists it is not overwritten. Open the saved /Game/Generated/Maps/OpeningDemo in the editor and verify its World Settings use CrossingOpeningGameMode (or a compatible derivative), that PlayerStart is valid, and that PIE starts the intended opening, not the legacy market. If the editor script leaves the editor open, close it before further build steps.

```powershell
.\Tools\Test-Windows.ps1 -EngineRoot $UE
.\Tools\Build-Windows.ps1 -EngineRoot $UE -Package
```

The test wrapper now runs the full standalone runner, existing design and isolation checks and Unreal Automation tests; creates a fresh report/log directory; rejects empty, missing or unsuccessful automation reports. A standalone compiler (g++, clang++, or cl.exe) must be in PATH. The MSVC execution path has not been exercised here.

The packaging script requires OpeningDemo.umap, explicitly cooks OpeningDemo, temporarily sets the startup map and global opening GameMode, runs UAT BuildCookRun, checks for Crossing.exe and restores the original DefaultEngine.ini bytes in finally. The optional -Configuration Shipping switch selects Shipping instead of Development. Output is under Builds/Windows/<timestamp>. Do not run multiple packaging jobs in the same checkout. If interrupted hard enough to bypass finally, restore Config/DefaultEngine.ini from Config/DefaultEngine.ini.crossing-package-backup before continuing.

## Acceptance gates still pending

No Unreal Engine or PowerShell was installed in the execution container; the PowerShell scripts were reviewed statically, not executed. No UE compilation, actual SaveGame filesystem roundtrips, rendered gameplay, touch/gamepad hardware verification, automation report or packaged EXE exists from this session. The default map remains unchanged in the repository; actual generated map assets, skeletons, authored Animation Blueprints, and navigation bounds are still required for full acceptance. Verify:
- PIE: new game, continue/F9 in every overlay, save V9, old V1–V8 checkpoints, both city branches, return/home path, repeated cell transitions and fall recovery.
- Movement, camera, input, UI, NPCs, authored traversal, optional exploration, puzzles, audio and cinematics visually and interactively.
- Windows packaged launch and performance on target hardware, then Android separately.

Only standalone policy regressions and listed static checks are accepted. No claim that the full game or 100-patch plan is complete.

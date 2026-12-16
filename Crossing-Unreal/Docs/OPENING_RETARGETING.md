# Opening retargeting pipeline — partial P028/P029/P090

All six vendored Rocketbox FBX binaries were parsed as FBX 7700 Model records: each has 80 LimbNode records and all 17 named target bones (102/102 mapping matches). The BVH parser/role mapping passed 10 local fixture checks and Python syntax compilation; Blender and Unreal are not available in the execution environment. No exported FBX sequences or compiled .uasset animations are claimed.

From Crossing-Unreal (with Python, Blender and UE installed):

```powershell
python Tools/retarget_opening_motion.py --check-only
python Tools/test_retarget_opening_motion.py
blender --background --python Tools/retarget_opening_motion.py
# Existing Import-OpeningCharacters.ps1 must have produced a fresh character staging report.
& "$UE/Engine/Binaries/Win64/UnrealEditor-Cmd.exe" Crossing.uproject -run=pythonscript -script=Tools/import_opening_animations.py -unattended -nop4
```

The Blender exporter requests 72 in-place animation FBX files (12 states x 6 rigs), applies source delta rotations in target rest axes, preserves facial/finger rest bones, and scales vertical pelvis motion to target proportions. Retargeting remains provisional: joint orientation, arm reference poses, foot contacts, exported hierarchy and imported skeleton compatibility must be inspected. It does not use IK or motion capture. The Unreal importer requires one character candidate per role, three LODs, exact skeleton and complete FBX inputs before starting; refuses existing staging paths and reports; verifies each imported sequence. Partial failed output is not automatically deleted. Archive it and use a clean staging attempt. No runtime profiles are promoted automatically.

## Graph generation (editor commandlet source)
After importing all 72 sequences, build the CrossingEditor target and run:
```powershell
& "$UE/Engine/Binaries/Win64/UnrealEditor-Cmd.exe" Crossing.uproject -run=CrossingBuildOpeningAnimGraphs -unattended -nop4
```
The commandlet is designed to create six skeleton-specific Animation Blueprints with twelve sequence players, Blend Poses by Int, native ActiveMotionIndex and 0.15-second transition pins, compile each graph and stage a candidate profile after ResolveForRole. All input roles/clips must pass preflight. Candidate profiles stay under each role's AnimationBlueprints directory and must not be promoted before visual mesh-transform, animation orientation, transition, and loop review. Refuses existing destination packages. No UE compilation or generated Blueprint assets verified here. Rebuild and address engine API/compiler errors before relying on the commandlet. If a run fails partway, preserve or archive prior generated staging content rather than replacing it. No changes to legacy runtime profiles or story.

## Staging quality gate
The animation importer now records actual sequence duration. Run `node Tools/validate_opening_animation_reports.cjs --self-test` then `Tools/Build-OpeningAnimGraphs.ps1 -EngineRoot $UE` after generating fresh character and animation reports. The wrapper rejects missing/duplicate roles or states, cross-role meshes/skeletons, noncanonical clip paths, fewer than 3 LODs, invalid clip lengths or missing review flags before invoking the editor commandlet. Duration tolerance is two frames at 24 fps to accommodate import timing conventions. 18 fixture checks executed in a JavaScript isolate; no real report, engine compile, PowerShell execution or visual playback tested. Older reports without duration must be regenerated from a clean staging attempt; preserve existing assets before doing so.

## Retarget provenance gate
Full six-role exports now write OpeningRetargetReceipt.json with SHA-256 hashes and byte lengths for each rig, source BVH and exported FBX. The Unreal importer recomputes these before staging. Partial-role exports deliberately do not create a complete receipt. Existing staging generated before this change must be archived and regenerated. This is an integrity check against accidental changes after export, not a signature or proof of animation quality. Run `python Tools/test_opening_retarget_receipt.py`. Nine local filesystem fixture tests passed; Blender and UE remain unexecuted.

## Integrated movement and asset acceptance
P028–P030: walk/run playback scaling is calibrated provisionally at 140/380 cm/s with bounded rates; blend durations vary from 0.08–0.18 s. Generator requires visible PlayRate pins and per-child blend-time pins, and fails rather than silently dropping wiring. Run `python Tools/run_regression.py --only OpeningClipPolicy OpeningPlaybackPolicy`. The new playback policy was compiled with g++ C++17 strict warnings and executed locally: 16,859 checks passed. Source test runner now includes public header path and both suites in its expected inventory. Once all candidate graphs exist, run `Tools/Test-OpeningAnimationAssets.ps1 -EngineRoot $UE` or `Tools/Test-Windows.ps1 -EngineRoot $UE -RequireAnimationAssets`. The dedicated UE test checks all six candidate profiles and 72 clips and role mismatch rejection. The normal Windows test filter now targets Crossing.Opening; other legacy UE test namespaces can still be run separately with Automation RunTests Crossing. No UE compile, animation playback, child reset, foot contact, visual acceptance or timing measurement performed. Existing staged graphs must be archived and regenerated to use the new policy.

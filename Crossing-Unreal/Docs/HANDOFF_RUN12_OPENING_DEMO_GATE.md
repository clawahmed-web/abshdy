# Crossing Opening Demo gate — 2026-12-30 run 12

## Scope
Only Crossing-Unreal. Preserve the owner-authored world, campaign, chapter graph, dialogue, and story content. Do not modify Abshdy assistant or BATMAN files.

## Current PR evidence
- PR #62 is open and targets crossing-unreal.
- Its description confirms the PowerShell campaign wrapper has not been executed on Windows PowerShell 5.1 or PowerShell 7.
- No exact-head Actions run, UE5.9 compile, map generation, PIE, playable map, EXE, or APK is claimed.
- PRs #59–#61 are separate opening prerequisite/audit changes; their isolated test evidence must not be treated as proof that the #62 wrapper works.

## Required next execution
1. Re-fetch PR #62 HEAD and diff; do not rely on a prior handoff SHA.
2. Run Tools/run_campaign_opening_validation.ps1 on Windows PowerShell 5.1.
3. Run the same committed script on PowerShell 7.
4. Record exact HEAD, command lines, exit codes, and sanitized logs.
5. Fix any failure before adding features.
6. Run the read-only OpeningDemo prerequisite audit and report missing project descriptor, map script, UnrealEditor, UnrealEditor-Cmd, or Build.bat separately.
7. Only when prerequisites are present, proceed to UE5.9 project validation and an owner-approved visible opening map.

## Acceptance boundary
No Windows execution or Unreal installation was available in this run. No script execution, build, map, PIE, or visual acceptance is claimed. No narrative content was changed.

## Resume checkpoint
First action: fetch the live PR #62 head and confirm that the branch still contains the hardened runner and all retained files remain under Crossing-Unreal/.

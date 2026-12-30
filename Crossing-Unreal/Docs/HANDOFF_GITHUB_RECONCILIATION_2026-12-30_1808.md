# Crossing GitHub reconciliation — 2026-12-30 18:08 Africa/Cairo

## Current GitHub state
- Repository: clawahmed-web/abshdy.
- PR #62 is open, unmerged and currently mergeable.
- Base branch: crossing-unreal.
- Head branch: work/crossing-campaign-opening-validator-20261230.
- Exact head: d7856b1c6bc2b65d68c3fc38cbf6b04e08e747a9.

## Scope review
The reviewed campaign direction keeps the player as Khaled and treats the 20-dimension, 150-timeline and 1000-decision atlas as approved design scope, not a completed script. The visual demo priority remains farm/canal reflection and transition, desert/city walls, woman, guards, prison and palace. No narrative content was authored or changed in this checkpoint.

## Runner status
The PowerShell wrapper is present at Tools/run_campaign_opening_validation.ps1. It resolves a concrete Python command, rejects aliases/functions, checks the campaign file, test directory and validator, scopes PYTHONPATH to the process, runs the seven-test suite and then validates CampaignOpening.json.

The wrapper has not been executed on Windows PowerShell 5.1 or PowerShell 7. No exact-head Actions run, UE5.9 compile, saved opening map, PIE test, EXE or APK is claimed.

## Resume
1. Run the wrapper on Windows PowerShell 5.1 and PowerShell 7.
2. Fix any observed failure before expanding.
3. Add or enable a Crossing-only CI workflow only after the command is validated in the intended shell.
4. Proceed to UE5.9 Opening Demo work; do not let validator maintenance replace visible gameplay progress.
5. Keep all changes within Crossing-Unreal/ and preserve user-authored story boundaries.

This is a documentation checkpoint; it is not a test result.
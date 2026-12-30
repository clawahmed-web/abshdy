# Campaign opening validation runner handoff — 2026-12-30 15:09 Africa/Cairo

## Scope
All retained changes in this increment are under `Crossing-Unreal/`. No campaign/story text, chapter graph, Unreal map, or game source was changed.

## Added
- `Tools/run_campaign_opening_validation.ps1`
- Uses the Python test module `test_campaign_opening_validation.py`.
- Sets a temporary process-scoped PYTHONPATH and restores its previous value in a finally block.
- Runs the read-only validator against the committed `Design/CampaignOpening.json`.
- Stops on either test or validator failure and propagates a non-zero failure.

## Exact command
From any PowerShell working directory:
`powershell -NoProfile -ExecutionPolicy Bypass -File <path-to-Crossing-Unreal>/Tools/run_campaign_opening_validation.ps1`

The script itself has not been executed in this managed environment. The seven Python cases were previously exercised in an isolated run against GitHub-matched blobs; that is not a claim about this new PowerShell wrapper.

## Safety and acceptance boundary
- The runner does not modify JSON or narrative content.
- No Unreal Editor, compile, map generation, PIE, EXE or APK was run or produced.
- Next: run this wrapper in Windows PowerShell 5.1 and PowerShell 7 on a full checkout, capture both exit codes, then proceed to UE5.9 preflight.
- Keep the Opening Demo acceptance count at 0/100 until runtime evidence exists.

## GitHub
Branch: `work/crossing-campaign-opening-validator-20261230`
Starting PR head before this increment: `26de980cf2449ef31aaa69814a388fc83804a41f`
This handoff commit is followed by the source runner commit in the same branch; re-fetch PR #62 for the authoritative final head.

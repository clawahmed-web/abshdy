# Crossing opening validator handoff — 2026-12-30 16:11 Africa/Cairo

## Verified GitHub state
- Repository: clawahmed-web/abshdy; scope remains Crossing-Unreal/ only.
- PR #62 is open and unmerged.
- Head branch: work/crossing-campaign-opening-validator-20261230.
- Exact HEAD: c9df0b7804f5a8c4fe639eefd3792d2c4c074205.
- Base: crossing-unreal at 70387315b9615add0a19016f85e8e5a3ed7d13ce.
- GitHub currently reports mergeable=true.
- Exact-head workflow runs: none. Combined status entries: none.

## Source/tool checkpoint
- Tools/run_campaign_opening_validation.ps1 exists at the exact HEAD.
- It sets a temporary PYTHONPATH, runs the campaign-opening unittest discovery, then validates Design/CampaignOpening.json, and restores PYTHONPATH in finally.
- The script has NOT been executed under Windows PowerShell 5.1 or PowerShell 7 in this cycle. No wrapper test or UE build is claimed.
- The prior seven Python validator tests were run in an isolated Python environment against GitHub-matching file blobs; that is not a full repository checkout CI run.

## Campaign and narrative boundary
- CAMPAIGN_V2 remains authoritative. The old market graph is a preserved prototype, not the new canonical opening.
- The approved visual opening requires the farm/canal, desert/city walls, woman, guards, prison and palace direction, but no new story scenes/dialogue were authored here.
- Deferred dimensions remain deferred. Khaled's final human rig and actual map assets remain unverified.

## Resume
1. Execute the PowerShell wrapper on Windows PowerShell 5.1 and PowerShell 7 where available.
2. If either fails, fix the wrapper and rerun only the failing environment.
3. Run the seven Python tests on a full checkout at the exact SHA.
4. Continue toward a saved UE5.9 OpeningDemo map and replaceable human Khaled; do not claim PIE, EXE or playable acceptance until observed.
5. Keep all changes inside Crossing-Unreal/ and do not merge PR #62.

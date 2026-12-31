# Crossing JSON duplicate-key guard handoff — 2026-12-29

Branch: `work/crossing-json-duplicate-key-guard-20261229`
Base: `d8894a675acb3eefcf11d50e33cdfaec52fd6bf2`
Validator commit: `59476f3233a767a1431bd2a5816071fc6f8666de`
Test commit: `c07ff4daccb299263a9ee8245a70d44ed08e7740`

## Delivered
- CampaignOpening JSON loading now uses an object-pairs hook that rejects duplicate keys instead of silently accepting the last value.
- Added a deterministic regression that feeds duplicate JSON keys through the same `json.loads(..., object_pairs_hook=...)` path used by the CLI.
- Changes remain entirely under `Crossing-Unreal/`; no campaign story content was changed.

## Verification boundary
Source and test were committed through GitHub. Python was not available in this connector operation, and no exact-head workflow is configured/reported for this branch. The new test is NOT RUN. No UE5.9 compile, PIE, saved map, assets or playable Opening Demo is claimed.

## Resume
At repository root run:
`python -m unittest discover -s Crossing-Unreal/Tools/tests`
Then:
`python Crossing-Unreal/Tools/Validate-CampaignOpening.py Crossing-Unreal/Design/CampaignOpening.json`
Record exit codes and exact HEAD. Keep user-authored CampaignOpening content unchanged.

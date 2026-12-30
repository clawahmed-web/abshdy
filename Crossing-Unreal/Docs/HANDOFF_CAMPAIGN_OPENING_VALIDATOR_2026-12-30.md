# Campaign Opening graph validator handoff — 2026-12-30

## Scope
Only `Crossing-Unreal/` was changed. The validator reads the user-approved `Design/CampaignOpening.json`; it does not edit narrative content or infer missing story branches.

## Changes
- `Tools/validate_campaign_opening.py` validates schema version, start node, unique IDs, outgoing references, ending/pending semantics, unresolved-note types and reachability.
- `Tools/tests/test_campaign_opening_validation.py` adds five regression tests.

## Verification
- Five Python unittest cases passed in an isolated Python 3.13 fixture run.
- The fixture mirrored the checked-in graph's structural data and branch labels. This was not a checkout-based test run and not GitHub Actions.
- No UnrealEditor, UAT, compile, saved map, PIE, EXE or APK was run or produced.

## Resume
Run the test file from `Crossing-Unreal/Tools/tests` against the exact branch checkout, then run the validator directly against `Crossing-Unreal/Design/CampaignOpening.json`. After data validation, continue the saved OpeningDemo map path with UE5.9 on Windows. Do not mark any patch accepted until engine/runtime evidence exists.

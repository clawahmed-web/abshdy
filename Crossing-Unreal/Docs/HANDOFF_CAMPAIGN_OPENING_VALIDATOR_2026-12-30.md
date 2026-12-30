# Campaign Opening graph validator handoff — 2026-12-30

## Scope
Only `Crossing-Unreal/` was changed. The validator reads the user-approved `Design/CampaignOpening.json`; it does not edit narrative content or infer missing story branches.

## Changes
- `Tools/validate_campaign_opening.py` validates schema version, start node, unique IDs, outgoing references, ending/pending semantics, unresolved-note types and reachability.
- It now rejects non-boolean `ending` values and unsupported `status` values instead of silently treating malformed states as ordinary non-terminal nodes.
- `Tools/tests/test_campaign_opening_validation.py` contains seven regression tests, including the two malformed-state cases.

## Verification
- The original five tests were previously run only in an isolated Python 3.13 fixture; they were not checkout-based and not GitHub Actions.
- The two new regression tests have been committed but have not yet been executed.
- No UnrealEditor, UAT, compile, saved map, PIE, EXE or APK was run or produced.

## Resume
Run `python -m unittest discover -s Crossing-Unreal/Tools/tests` from an exact checkout of this branch, then run the validator directly against `Crossing-Unreal/Design/CampaignOpening.json`. Fix any failures before extending the validator. After data validation, continue the saved OpeningDemo map path with UE5.9 on Windows. Do not mark any patch accepted until engine/runtime evidence exists.


## Scheduled audit — 2026-12-30 10:13 Africa/Cairo

- Re-read Crossing-Unreal/AGENTS.md and PROGRESS.md on this work branch. The project contract still prioritizes a visually credible playable farm/canal/desert/city opening and distinguishes source/data checks from Unreal acceptance.
- PR #62 remains open and targets `crossing-unreal`. Its seven validator tests are recorded, but the two malformed-state tests have not been executed and no exact-head Actions result is recorded.
- No narrative data was changed in this audit. The next step is to run all seven validator tests against an exact checkout and validate the actual CampaignOpening.json, then proceed to the Windows UE5.9 map/PIE gate when that environment is available.
- No map, EXE, APK or playable build is claimed.

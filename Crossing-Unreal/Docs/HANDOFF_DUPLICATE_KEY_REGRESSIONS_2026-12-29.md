# Crossing duplicate-key regression handoff — 2026-12-29

Branch: work/crossing-campaign-parser-regressions-20261229
Base: 21ba22489f2f14b3e091d7aa079eb84529e6abb0 (PR #56 head)

## Delivered
- Added focused regression coverage for duplicate JSON keys nested in objects and inside later array entries.
- Added a positive case proving the same key name remains valid in separate objects.
- Kept all changes under Crossing-Unreal/Tools/tests and Crossing-Unreal/Docs.
- No campaign content, dialogue, choices, or endings were changed.

## Verification boundary
Tests are committed but not executed in this run. No Unreal compile, PIE, saved map, real character asset or playable Opening Demo is claimed. The existing PR #56 parser change remains the code under test.

## Resume
Run from repository root:
python -m unittest discover -s Crossing-Unreal/Tools/tests
Then:
python Crossing-Unreal/Tools/Validate-CampaignOpening.py Crossing-Unreal/Design/CampaignOpening.json
Record both exit codes against the exact resulting HEAD. Keep CampaignOpening.json owner-authored.

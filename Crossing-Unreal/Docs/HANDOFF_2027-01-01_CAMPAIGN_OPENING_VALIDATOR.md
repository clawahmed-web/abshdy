# CampaignOpening structural validator handoff — 2027-01-01

## Scope
Only `Crossing-Unreal/` on `crossing-unreal`. The validator reads the approved `Design/CampaignOpening.json` outline; it does not add or rewrite story events, dialogue, choices or character actions.

## Change
- Added `Tools/validate_campaign_opening.py` to validate version, node identity, bounded fields, explicit ending nodes, and all `next`/choice references.
- Rejects duplicate JSON keys, non-standard numeric constants, invalid UTF-8, oversized inputs, unknown fields and dangling references.
- Preserves nodes marked `continuation pending`; missing narrative remains the user's writing task.
- Added six tests, including validation of the current campaign outline.

## Verification
- Validator and regression implementation commit: `5700c9664120730144d314e2a4530c3caf917cb5`.
- Run command: `python Crossing-Unreal/Tools/validate_campaign_opening.py`.
- Test command: `python -m unittest discover -s Crossing-Unreal/Tools -p "test_campaign_opening.py"`.
- Engine, map generation, Blender, Windows PowerShell wrapper, Unreal compile/PIE and packaged builds are not part of this check and remain unverified.

## Resume
1. Run the two commands above on the exact branch SHA.
2. Add the validator to the approved data-preflight workflow without touching files outside `Crossing-Unreal/`.
3. Resume the visual Opening Demo package only when UE5.9 and licensed human/animation assets are available.

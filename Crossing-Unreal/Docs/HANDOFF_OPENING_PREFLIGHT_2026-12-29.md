# Opening outline integrity handoff — 2026-12-29

Base: cd7b3dae587e837e10e2789acb09667c4d4d5ca9
Branch: work/crossing-terminal-node-integrity-20261229
Latest validator commit: d61c5dded1be06ed49800142923aa2e09c806821
Latest test commit: d8894a675acb3eefcf11d50e33cdfaec52fd6bf2
Scope: Crossing-Unreal/ only.

## Delivered
- Campaign V2 validator rejects nodes marked ending=true when they also declare a next edge or non-empty choices.
- Added two regressions for terminal nodes with next and choices.
- Existing owner-authored CampaignOpening.json is unchanged. home_end remains valid; continuation-pending nodes are not forced to become endings.
- No story text, dialogue, event, or outcome was authored or changed.

## Verification
No Python interpreter was available in this GitHub connector operation, and no exact-head workflow is configured/reported for this branch. Source and test files are committed but unexecuted. This is data validation only, not UE5.9 compile/PIE, asset integration, saved map or playable demo acceptance.

## Resume
At repository root run:
python -m unittest discover -s Crossing-Unreal/Tools/tests
Then run:
python Crossing-Unreal/Tools/Validate-CampaignOpening.py Crossing-Unreal/Design/CampaignOpening.json
Record both exit codes and the exact SHA. Keep pending nodes pending. Resume Opening Demo engine integration only with UE5.9 and asset evidence. Preserve all campaign text as owner-authored.

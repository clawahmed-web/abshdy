# Opening outline preflight handoff — 2026-12-29

Base: d91794a6602978b59278cbdededca70e065009dd
Branch: work/crossing-opening-preflight-20261229
Latest validator commit: 606f1126f0d080f524f935fe69a6187a116ce7b2
Latest test commit: cd7b3dae587e837e10e2789acb09667c4d4d5ca9
Scope: Crossing-Unreal/ only.

## Delivered
- Tools/Validate-CampaignOpening.py validates the existing owner-authored Design/CampaignOpening.json.
- Checks unique node IDs, start node, choices object shape, next edges, and target existence.
- Adds finite limits of 500 nodes, 64 choices per node, and 120 characters per node ID.
- Tests load the hyphenated script by explicit file path and cover malformed edges, duplicate IDs, malformed choices, and both resource limits.
- No narrative text or outcome was added or rewritten.

## Verification
Source and tests committed but not executed in this GitHub-only operation. Exact-head CI is absent. This is data validation only, not UE compile/PIE, saved map, character asset, or playable demo acceptance.

## Resume
Run python -m unittest discover -s Crossing-Unreal/Tools/tests from repository root at exact SHA cd7b3dae587e837e10e2789acb09667c4d4d5ca9, then run the validator against the committed CampaignOpening.json. Keep pending nodes explicitly pending. Continue UE5.9 Opening Demo integration only with engine/assets evidence.

# Crossing Unreal — Progress

## Current checkpoint — strict campaign JSON numeric validation
- Scope: `Crossing-Unreal/` only.
- Branch: `work/crossing-reject-overflow-json-numbers-20270101`.
- Base: `be34b98e20cf3cbd9cc05620c1ea4ac1b30d7677`.
- Parser implementation: `13d5e2cc7f12393bec2a6a40a241e7fe87bdeb50`.
- Regression tests: `acd8621c31e1d1763ffae5f799b365c85d44f33a`.
- Strict JSON parsing now rejects NaN/Infinity tokens and numeric literals that overflow Python float (e.g. 1e999 and -1e999).
- Finite JSON floats remain accepted.
- No CampaignOpening data, world plan, chapter graph, dialogue, or story events were modified.

## Verification
- Added regression coverage for positive and negative float overflow.
- Added a focused campaign JSON validation workflow. The initial workflow run failed because Tools was not on Python's import path; after adding `PYTHONPATH=Tools`, exact head `04ff6608db8e90c72dfbee982d847c6a2086bb92` passed run 53057419618.
- No local Python suite, PowerShell wrapper, Unreal compile, map build, PIE, Windows package or Android package is claimed.

## Resume
1. Run `Crossing-Unreal/Tools/tests/test_campaign_opening_validation.py` on exact PR head.
2. Inspect full Crossing-Unreal test workflow and fix failures.
3. Resume Opening Demo preflight only after data validation is green.
4. Keep all implementation under Crossing-Unreal/ and leave story writing to the user.

Do not merge stacked PRs independently or without explicit approval.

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
- A temporary focused GitHub Actions workflow was used to execute the campaign JSON tests; it exposed a missing Tools import path, which was fixed with `PYTHONPATH=Tools`. Exact source/test head `04ff6608db8e90c72dfbee982d847c6a2086bb92` passed run 53057419618. The temporary workflow file was then removed so all persistent Crossing changes remain under `Crossing-Unreal/`.
- No local Python suite, PowerShell wrapper, Unreal compile, map build, PIE, Windows package or Android package is claimed.

## Resume
1. Run `Crossing-Unreal/Tools/tests/test_campaign_opening_validation.py` on exact PR head.
2. Inspect full Crossing-Unreal test workflow and fix failures.
3. Resume Opening Demo preflight only after data validation is green.
4. Keep all implementation under Crossing-Unreal/ and leave story writing to the user.

Do not merge stacked PRs independently or without explicit approval.

## Current checkpoint — bounded campaign JSON input
- Branch: `work/crossing-campaign-input-size-bound-20270101`
- Exact source/test SHA: `502d16bafa6ebc4e20aef4f20fde7a9aca206d2f`
- `parse_campaign_json` now rejects UTF-8 input larger than 1,000,000 bytes before decoding; the budget is byte-based, not character-count based.
- Added regressions for oversized ASCII and multibyte UTF-8 input.
- No CampaignOpening graph, chapter graph, world, dialogue, or narrative content changed.
- No Actions run is configured/returned for this exact head. Tests were not executed in this run. Unreal compile/PIE and playable Opening Demo remain unverified.

Resume: run `PYTHONPATH=Tools python -m unittest discover -s Tools/tests -p 'test_campaign_opening_validation.py'` from `Crossing-Unreal/`; fix failures before continuing Opening Demo map/asset preflight. PR [#70](https://github.com/clawahmed-web/abshdy/pull/70) is stacked on PR #69 and remains unmerged.

## Campaign parser UTF-8 scalar guard
- Added strict UTF-8 encoding validation before byte-budget comparison. Python strings containing unpaired surrogate code points now raise a stable `CampaignJsonEncodingError` rather than leaking a raw `UnicodeEncodeError`.
- Added a regression for an unpaired surrogate. Campaign/story/world data remains unchanged.
- Exact-head Actions validation is pending; no test or Unreal compile/PIE result is claimed until CI reports it.
- Resume: inspect exact SHA CI; if green, continue Opening Demo asset/map preflight without authoring narrative content.

# Campaign Opening strict JSON numeric token handoff — 2027-01-01

## Scope
Only `Crossing-Unreal/` changed. No owner-authored narrative, dialogue, choice text or campaign graph content changed.

## Change
`Tools/validate_campaign_opening.py` now supplies a `parse_constant` callback to Python's JSON decoder and rejects `NaN`, `Infinity`, and `-Infinity`. These non-standard constants are accepted by Python's decoder by default even though they are not valid JSON numeric tokens. Duplicate object keys, including escaped-equivalent keys, remain rejected.

## Regression coverage
- Reject NaN.
- Reject Infinity.
- Reject -Infinity.
- Preserve ordinary finite JSON number parsing.

## Exact commits
- Source: `a161eabd4f4207d4785cdca83983013712151e9b` and CLI catch hardening `74eab96a12af283d108396eee030b1ed54b6b54b`
- Tests: `1c9da4921128ee65a43f36615090374fbd7cc6f5`
- Progress: `67a2ddae96d3e9410a301bd0c6bb41e7e911fef9`

## Verification boundary
No exact-head CI run or local Python execution is claimed for this increment. No Windows PowerShell 5.1/7 wrapper execution, Unreal compile, map generation, PIE, EXE or APK is claimed.

## Resume
1. Run `python -m unittest discover -s Crossing-Unreal/Tools/tests` from an exact checkout.
2. Run `Crossing-Unreal/Tools/run_campaign_opening_validation.ps1` on Windows PowerShell 5.1 and PowerShell 7.
3. Inspect the exact-head results and repair failures before extending the validator.
4. Keep all changes under `Crossing-Unreal/`; preserve the current OpeningDemo and do not author narrative content.

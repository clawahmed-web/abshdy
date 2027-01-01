# Crossing loader invalid-Unicode input regressions

Date: 2027-01-01

## Change
- Add a direct loader regression for a Python string containing an unpaired Unicode surrogate. The loader must convert the UTF-8 encoding failure into the documented `ValueError`.
- Add direct loader cases for non-text inputs (`None`, bytes, and integer) to ensure the public boundary rejects them with a concise validation error.
- No production code changes; the existing loader already implements both checks.

## Verification
- Exact-head root validator CI pending.
- The stacked parent PR #91 already covers UTF-8 byte boundaries, including a multibyte exact-limit payload and an oversized CLI file.

## Scope
Only Crossing validator tests and documentation changed. Narrative, dialogue, choices, campaign data and assets remain untouched. No Unreal compile/PIE or packaged build claimed.

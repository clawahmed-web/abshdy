# Crossing campaign validator — nesting guard

## Changes
- Convert JSON parser recursion exhaustion into a stable CampaignValidationError instead of leaking a raw RecursionError.
- Add a deeply nested JSON regression to ensure the validator fails closed.
- No campaign narrative, dialogue, choices, or approved outline content changed.

## Verification
- Exact-head Python 3.12 CI pending.
- No Unreal compile, PIE, map generation, or packaged build is claimed.

## Next
- Add the nesting-boundary result to the campaign preflight handoff after exact-head CI passes.


## Test fixture correction
- The first CI run showed the original nested array was parsed successfully but failed the campaign-root schema check before exercising recursion handling.
- Updated the fixture to keep a valid campaign root and place the nested structure under the allowed `unresolved` field, so parser depth is reached before semantic validation. Exact-head rerun pending.

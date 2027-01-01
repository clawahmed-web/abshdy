# Crossing campaign validator boundary tests

## Changes
- Add an oversized-source regression at the 1,000,001-byte boundary.
- Add invalid Unicode surrogate rejection coverage.
- Add explicit rejection tests for unknown root-level and node-level fields.
- No campaign story, dialogue, choices, or approved outline content changed.

## Verification
- Exact-head Python 3.12 campaign-outline CI is pending.
- No Unreal Engine compile, PIE, map generation, or packaged build is claimed.

## Next
- Connect this validator to the existing approved data-preflight workflow and retain the fail-closed schema boundary.

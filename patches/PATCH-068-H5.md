# PATCH-068-H5 — exact transfer-boundary regressions

## Change
Added JVM regressions for exact MAX_BYTES acceptance, MAX_BYTES+1 rejection, and zero-read fallback overflow rejection. These tests lock down the H3/H4 bounded-read behavior.

## Verification
The tests are committed as a candidate only. GitHub Actions must pass on the exact head SHA before acceptance. No physical handset, emulator, or live peer integration is claimed.

## Next
After CI, continue the H2 Android/Web encrypted .abchat round-trip and import conflict QA. Preserve manual user approval and all banking/wallet/payment exclusions.

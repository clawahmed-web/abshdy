# PATCH-068-H4 — enforce the transfer byte ceiling

## Change
The bounded Android chat-transfer reader now rejects caller-supplied limits outside 1..MAX_BYTES. This closes a policy gap where a future caller could accidentally raise the limit above the documented 1.5 MB ceiling or pass a non-positive value.

## Tests
Added JVM coverage for zero, negative, and above-maximum limits. Existing H3 zero-progress regression and maximum-size rejection remain in the same test class.

## Verification
Candidate commit chain:
- Source: 5f90f319633e4e11b31a394b35ae4770b4f93f34
- Tests: 4ca788e1c65319bd1867992238efbe5d3034986d

GitHub Actions must run against the final PR head SHA. No local Gradle execution, emulator, physical handset, or live peer integration is claimed.

## Safety and next step
This remains manual, user-approved text-file transfer only. No banking, wallet, or payment app interaction; no background access; no automatic network sync. Next, resolve exact-SHA CI and continue H2 Android/Web encrypted-file round-trip verification.

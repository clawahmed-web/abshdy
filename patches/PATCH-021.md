# Patch 021 — First-owner setup race protection

Date: 2026-12-04  
State: Implemented; CI pending.

## Delivered

- First-owner setup now takes an in-process gate before password hashing, so concurrent requests cannot both create an owner.
- If saving the new owner fails, the in-memory insertion is rolled back before the gate is released.
- Added an integration regression that sends two simultaneous setup requests to a fresh loopback server, expects one success and one conflict, and confirms one user is stored without the plaintext password.

## Verification

- Node tests, JavaScript syntax checks, backup restore, Android unit tests/build, and APK permission check: pending this commit.
- Multi-process setup races and account recovery: not covered by this patch.

## Next

Continue original Patch 022 after CI passes.

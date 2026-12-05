# PATCH-022 — Scrypt password-storage regression coverage

Date: 2026-12-05
State: The regression is implemented and passes locally; GitHub Actions for this code revision is pending.

## Delivered

- Extended the simultaneous first-owner setup test to inspect the persisted user record.
- The regression requires a canonical 16-byte salt and 64-byte Scrypt digest, re-derives the expected key from the correct password, rejects a wrong-password derivation, exercises successful and failed login requests, and confirms plaintext is absent.
- Source review confirms login compares equal-length derived keys with the Node timingSafeEqual function.

## Verification

- node --check passed for server.mjs, web/app.js, and test/server.test.mjs.
- node --test test/*.test.mjs passed 49/49. The suite required loopback access to temporary servers; the sandbox blocked it, so the successful run used approved local-test execution.
- node scripts/restore-drill.mjs passed: 6 files / 11,774 bytes restored and verified; temporary output removed.
- npm was unavailable in this shell, so package scripts were run directly through Node.

## Remaining

- GitHub Actions for this revision is pending. This note will be updated with the run result before starting the next original patch.
- Next original item: PATCH-023, HttpOnly/SameSite cookie hardening review.

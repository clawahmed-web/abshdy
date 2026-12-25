# PATCH-022 — Scrypt password-storage regression coverage

Date: 2026-12-05
State: Verified locally and in GitHub Actions run 47492227731.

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

- GitHub Actions [run 47492227731](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731) passed Node syntax checks, npm test, backup restore, Android unit tests/build, and the APK no-Internet-permission check (49/49 Node tests).
- Android APK package artifact [15920792199](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731/artifacts/15920792199) expires 2026-12-12; SHA-256: 2e0f3eae5dd3b73860cb007dbb9004fb48b3e5c738b1fa41553e3a0c6997e901.
- Next original item: PATCH-023, HttpOnly/SameSite cookie hardening review.

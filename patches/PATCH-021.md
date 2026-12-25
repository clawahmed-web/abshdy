# Patch 021 — First-owner setup race protection

Date: 2026-12-04  
State: Implemented and CI-verified.

## Delivered

- First-owner setup now takes an in-process gate before password hashing, so concurrent requests cannot both create an owner.
- If saving the new owner fails, the in-memory insertion is rolled back before the gate is released.
- Added an integration regression that sends two simultaneous setup requests to a fresh loopback server, expects one success and one conflict, and confirms one user is stored without the plaintext password.

## Verification

- GitHub Actions [run 47409467943](https://github.com/clawahmed-web/abshdy/actions/runs/47409467943) passed 39/39 Node tests, JavaScript syntax checks, backup restore (6 files / 11,774 bytes), Android unit tests, debug APK build, and the no-Internet-permission check.
- APK preview artifact [15881451107](https://github.com/clawahmed-web/abshdy/actions/runs/47409467943/artifacts/15881451107) expires 2026-12-11. Artifact ZIP SHA-256: `8f767254f84346a2f324b549274fa46d4ff81a6e8f92e2906e1d4af366416543`.
- Multi-process setup races and account recovery: not covered by this patch.

## Next

Continue original Patch 022 after CI passes.

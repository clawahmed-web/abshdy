# PATCH-025 — server-side session expiry and login throttle window

Date: 2026-12-05  
State: Verified locally and in GitHub Actions.

## Delivered

- Setup and login sessions now store an eight-hour server-side expiry matching the cookie's `Max-Age`.
- Expired session records are removed when used; moving the test clock backward does not revive an expired token.
- The login throttle regression verifies per-address blocking, exact `Retry-After`, and a successful login after the configured window.
- Added an injectable clock to server options for deterministic session and throttle tests; production defaults to `Date.now`.

## Verification

- JavaScript syntax checks passed for `server.mjs`, `web/app.js`, and `test/server.test.mjs`.
- `node --test test/*.test.mjs` passed 51/51, including expiry and throttle-reset coverage.
- `node scripts/restore-drill.mjs` passed: 6 files / 11,774 bytes restored and verified; temporary output removed.
- `git -c core.whitespace=cr-at-eol diff --check` passed.
- GitHub Actions [run 47496410224](https://github.com/clawahmed-web/abshdy/actions/runs/47496410224) passed 51/51 Node tests, backup restore, Android build/unit tests, and the no-Internet-permission check.

## Remaining

- Login throttling is in-memory and per-process; distributed abuse controls and explicit session revocation/admin tools remain open.
- The owner requested inserted PATCH-025-A for a full 3D editor before original PATCH-026.


# PATCH-024 — same-origin writes and security headers

Date: 2026-12-05  
State: Verified locally and in GitHub Actions run 47494709009.

## Delivered

- Added `X-Frame-Options: DENY` and `Referrer-Policy: same-origin` to JSON/API responses, including errors. Existing JSON no-store and nosniff headers remain in place.
- Added `X-Frame-Options: DENY` to static web responses; the existing Content Security Policy continues to restrict scripts, objects, base URLs, and framing.
- Expanded coverage for same-origin writes and rejection of `Origin: null`, a foreign host, and a scheme mismatch.
- Strengthened checks for static and API response security headers and CSP directives.

## Verification

- JavaScript syntax checks passed for `server.mjs`, `web/app.js`, and `test/server.test.mjs`.
- `node --test test/*.test.mjs` passed 50/50, including same-origin and rejected-origin cases.
- `node scripts/restore-drill.mjs` passed: 6 files / 11,774 bytes restored and verified; temporary output removed.
- `git -c core.whitespace=cr-at-eol diff --check` passed. The repository stores `server.mjs` with CRLF endings.
- GitHub Actions [run 47494709009](https://github.com/clawahmed-web/abshdy/actions/runs/47494709009) passed 50/50 Node tests, syntax checks, backup restore, Android unit tests/build, and the APK no-Internet-permission check.
- Android preview artifact [15921699865](https://github.com/clawahmed-web/abshdy/actions/runs/47494709009/artifacts/15921699865) expires 2026-12-12; SHA-256 `4fb7329e4a03054b9cfc7cacfa8cdd298a8e81ef74bce0fc288f1ae282c495f6`.

## Remaining

- Confirm the deployed HTTPS proxy overwrites forwarded-protocol headers before enabling trusted proxy mode.
- Next original item: PATCH-025, review login throttling and session-expiry behavior.


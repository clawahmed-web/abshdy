# Patch 007 — Library maintenance

Date: 2026-12-03
State: complete; recorded as its own fast-forward commit on remote develop after Patch 006

## Delivered

- Added owner-authenticated rule editing, including project-scope updates.
- Added owner-authenticated rule deletion.
- Added owner-authenticated file deletion that removes both the library record and its binary under ignored local storage.
- Added bilingual edit/delete buttons. File and rule deletion requires user confirmation.
- Kept library entries scoped to the signed-in owner.

## Checks

- npm test: PASS — 17 tests, 17 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check web/service-worker.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.
- git diff --check: PASS.
- Integration checks cover updating a rule and scope, unauthenticated delete rejection, file binary cleanup, and deleted-entry not-found behavior.

## Still open

- Browser visual and keyboard review remains open.
- Tesseract is not installed; OCR accuracy remains unverified.
- No multi-account roles or per-user isolation are implemented beyond the current single-owner account.

## Next

Patch 008: add per-source-address sign-in throttling and a repeated-failure test. OCR fixture evaluation remains open until Tesseract is available.

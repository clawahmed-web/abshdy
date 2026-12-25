# Patch 008 — Sign-in throttling

Date: 2026-12-03
State: complete; recorded as its own fast-forward commit on remote develop after Patch 007

## Delivered

- Added per-source-address login failure tracking.
- Blocks new password checks after eight failed attempts during a ten-minute window and returns HTTP 429 with a Retry-After header.
- Clears the tracked failure bucket after a successful login and bounds the in-memory address map.

## Checks

- npm test: PASS — 18 tests, 18 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check web/service-worker.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.
- git diff --check: PASS.
- Integration test verifies eight failed logins are rejected normally and the following attempt is rate-limited.

## Still open

- The limiter is process-local and resets when the server restarts; it is not shared across multiple server instances.
- It uses the connection source address and does not implement account recovery, multi-user roles, or a broader security review.
- Arabic/English OCR fixtures remain untested because Tesseract is unavailable.

## Next

Patch 009: package the cumulative source with a test report, SHA-256 manifest, and archive checksum. Real Tesseract fixture evaluation remains open for a later patch because Tesseract is not installed here.

# Patch 012 — Exact image-size boundary and source integrity

Date: 2026-12-03
State: Node integration verified on the isolated ChatGPT branch and reconciled into develop; subsequent patch work is tracked separately.

## Delivered
- Added exact 8 MiB and 8 MiB + 1 byte coverage for regular chat, streaming chat, and OCR. Oversized inputs return 413 before model/OCR calls or storage writes; accepted boundaries are passed through to mocked providers without retaining image bytes.
- Found actual source corruption in the previously uploaded Patch 010 server.mjs and web/app.js (literal truncation markers and missing ranges). Restored the missing ranges from intact Patch 009, retaining the available Patch 010 continuation logic; restored files parsed successfully and the entire Node test suite passed.
- Added a GitHub Actions verification workflow and Android debug build preparation on this branch. The first Android build was blocked because sdkmanager was absent; added SDK setup in a later workflow revision. Android completion requires a successful build and device testing.

## Verified
- GitHub Actions run 47103760633 (commit b77cd37a6f9e3ca9b8c73b3d74b7899f4cfa7cae): npm test PASS — 22/22, zero failed/skipped.
- npm run verify:backup PASS in the same workflow.
- JavaScript parse check PASS on reconstructed server and browser source; dedicated node --check added to subsequent workflow.
- See https://github.com/clawahmed-web/abshdy/actions/runs/47103760633.

## Still open
- Live OCR accuracy, real model inference, Android APK/device testing, browser visual QA, and owner priorities in README remain open.
- Source restoration uses previous intact ranges rather than the unavailable original local files. Review against the original Codex workspace if it becomes available.
- The patch was reconciled into develop without changing main. Real model/browser/Android checks remain open as listed above.

## Next
Patch 013: continue image validation and OCR fixture work where dependencies permit, then resume the V120 plan. Prioritize the Android preview and owner-requested continuous conversations and 3D mesh editing without skipping verification.

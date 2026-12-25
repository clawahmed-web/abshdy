# Patch 011 — Safe V1 backup restore drill

Date: 2026-12-03
State: complete after local checks; committed and synchronized as its own fast-forward commit on `develop`.

## Delivered

- Added `npm run verify:backup` and `scripts/restore-drill.mjs` to restore the original V1 ZIP into a unique system-temporary folder.
- Rejects absolute, drive-rooted, dot, and traversal paths before writing; each restored file is created without overwrite and compared byte-for-byte with its archive entry.
- Removes only the generated restore folder after confirming it is inside the system temp directory and has the expected prefix.
- Added tests for successful extraction/content comparison and traversal-path rejection.

## Checks

- `npm test`: PASS — 21 tests, 21 passed, 0 failed.
- `npm run verify:backup`: PASS — 8 archive entries, 6 files restored, 11,774 bytes checked, temporary folder removed.
- Original backup SHA-256: `7b4855ef4d55ad0375d42205ee771a17b1f335be0325795eab8e97527cd1c09a`.
- Package command repeated the test suite and passed seven JavaScript syntax checks.
- `git diff --check`: PASS.
- Remote synchronization used a new fast-forward commit on `develop`; `main` remains unchanged.

## Still open

- The final V120 release review and merge to `main` remain open.
- OCR fixture accuracy, browser review, Android build/device QA, and other plan items remain incomplete.

## Next

Patch 012: add exact image-size boundary coverage and prove oversized uploads are rejected before OCR or storage.

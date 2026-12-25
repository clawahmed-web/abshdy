# Patch 005 — Project chats and shared library

Date: 2026-12-03
State: complete; recorded as its own fast-forward commit on remote develop after Patch 004

## Delivered

- Added owner-scoped projects. The sidebar filters conversations by project, and new conversations inherit the selected project.
- Added retrieval of relevant messages from earlier conversations in the same project. Matching excerpts are sent as reference context with chat requests; content from other projects is excluded.
- Added owner rules with global or per-project scope. Rules are included in model context and can be saved from a chat message.
- Added a file library with global or project scope. Files up to 8 MB are stored outside `store.json` in ignored local `data/library/`, listed, searched, and downloadable.
- Added text/code matching for chat context. Retrieval scans the 40 newest eligible files, reads up to 64 KB from each, and includes up to four matching excerpts. Other file formats remain downloadable.
- Added bilingual library and project controls and bumped the PWA shell cache to replace the prior cached UI.

## Checks

- `npm test`: PASS — 15 tests, 15 passed, 0 failed.
- `node --check server.mjs`: PASS.
- `node --check web/app.js`: PASS.
- `node --check web/service-worker.js`: PASS.
- `node --check workers/enroll.mjs`: PASS.
- `node --check workers/ollama-worker.mjs`: PASS.
- `git diff --check`: PASS.
- Secret scan: no tracked secret-pattern matches. Runtime library files remain ignored under `data/`.

## Still open

- Browser visual, keyboard, and responsive review has not been performed.
- Automatic document extraction for PDFs, office files, and images is not included; OCR/document parsing remains a later patch.
- Recall is limited to matching excerpts from chats in the same project and to the newest 40 eligible library files. No-project chats do not share chat context with project chats.
- The app remains single-owner; multi-account privacy and roles are not implemented.

## Next

Patch 006: add an optional local OCR adapter with safe input handling and focused tests.

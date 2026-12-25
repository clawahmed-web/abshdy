# Patch 004 — Same-owner conversation sync

Date: 2026-12-03
State: complete; included in its own develop commit after Patch 003

## Delivered

- Added a 15-second visible-tab refresh for the open conversation and conversation list.
- Refreshes immediately when the browser tab becomes visible.
- Bumped the PWA shell cache so updated chat code replaces the earlier offline copy.
- Added an integration test with two independent login sessions for the same owner account.
- Verified that a conversation created from one session appears in the other and that guests remain unauthorized.

## Checks

- npm test: PASS — 14 tests, 14 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.

## Still open

- Synchronization requires the devices to use the same running server and owner account.
- This build supports one owner account; multi-account separation, roles, and account recovery are not implemented.
- Browser visual and multi-device network QA remain open.

## Next

Patch 005: add project-linked chats, same-project chat recall, and global/project rules and file library.

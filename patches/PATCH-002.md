# Patch 002 — Conversation management

Date: 2026-12-03
State: complete; included in its own sequential develop commit after Patch 001

## Delivered

- Added an authenticated PATCH endpoint to rename a conversation, with title validation.
- Added sidebar conversation search, rename, delete confirmation, and Markdown export controls.
- Kept conversation lookups scoped to the signed-in owner.
- Updated the changelog, project status, and 120-item checklist.

## Checks

- npm test: PASS — 11 tests, 11 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- Integration tests verify rename, invalid empty title rejection, deletion, and 404 after deletion.

## Still open

- Browser visual and keyboard QA for search, prompts, delete confirmation, and download.
- Conversation archiving is not implemented.
- Browser visual and keyboard QA remain open; GitHub sync is active, with main preserved for a later release review.

## Next

Patch 003: add streaming chat responses with cancellation and retry, with focused tests.

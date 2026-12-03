# Patch 001 — Local-first foundation

Date: 2026-12-03
State: complete; uploaded as the first project commit on remote develop

## Delivered

- Preserved the original V1 ZIP in backups/ and continued its features in the current project.
- Added a dependency-free Node.js API, local owner setup/login, persisted conversations, local Ollama adapter, image forwarding, hardware status, admin settings, and paid-service approval gate.
- Added responsive Arabic/English website source, primitive 3D editing/OBJ export, optional disabled-by-default Docker runner, encrypted device-job API, one-time enrollment, and an Ollama worker client.
- Added Android WebView project source, PWA shell cache, .gitignore, README, AGENTS, changelog, and project status.
- Added a 120-item completion ledger with verified, partial, and not-started states.

## Checks

- npm test: PASS — 10/10 tests.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.

The integration suite exercised owner setup/login/logout, session cookie flags, origin rejection, persistent conversation recovery after server restart, image MIME rejection and non-retention, paid-provider approval and encryption, disabled sandbox behavior, one-use device enrollment, job claiming/result storage, and status response. The initial local checkpoint had 10 passing tests; Patch 002 expanded the suite to 11.

## Still open

- No browser visual/responsive test was run.
- No local Ollama installation/model was available; real chat and vision inference were not run.
- Docker and sandbox images were unavailable; user code was not executed.
- Android SDK/Gradle were unavailable; no APK or device test was produced.
- Remote HTTPS worker traffic was not integration-tested.
- Image-to-3D, advanced mesh tools, streaming, conversation search/export, team accounts, OCR-specific evaluation, and production deployment remain incomplete.
- The existing remote main branch was inspected and preserved. This patch was uploaded to develop as commit a4e884c94a151eae0814510596a94d215e22a210, with the repository's original commit as its parent.

## Next

Patch 002: conversation management controls (rename/delete/search/export) and focused tests; it is recorded separately after this commit on develop.

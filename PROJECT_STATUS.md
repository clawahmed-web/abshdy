# Abshdy AI V120 project status

Last reviewed: 2026-12-03

## Current release state

**Patch 001 is complete locally; V120 is not complete.** The only seed available was Abshdy_V1_prototype.zip (7,107 bytes) containing a Python prototype and static files. The archive is preserved in backups/. This project directory had no existing Git metadata.

## Verified local environment

- Node.js: 20.18.0.
- npm: 10.8.2.
- Docker, Android SDK/ADB, and Gradle: not found in the execution environment.
- Ollama: not found in the execution environment.
- Android project files were authored but could not be built or run here.
- GitHub account login is clawahmed-web, but the GitHub App installation list was empty. The supplied repository request returned 404, so its branches and files have not yet been inspected. No GitHub files or refs have been changed.

## Feature status

| Area | Status | Evidence / remaining work |
|---|---|---|
| Responsive website | Implemented, pending browser verification | Arabic/English shell, chat, settings and modules are in web/. |
| Local chat | Implemented, integration unverified | Node adapter targets local Ollama; no Ollama runtime/model was available. |
| Persistent conversations | Implemented, tests pending | Owner session and data/store.json persistence are in server.mjs. |
| Programming and DBA | Partial | Mode-specific prompts exist; there is no database connection or DBA execution. |
| Image understanding/OCR | Partial | Image forwarding to a local vision model is implemented; model/OCR output is unverified. |
| Image-to-3D | Not started | Reference image preview only; no reconstruction model. |
| 3D mesh editing/export | Partial | Primitive meshes, rotation, scaling and OBJ export exist; no advanced sculpting or image reconstruction. |
| Hardware adaptation | Partial | CPU/RAM/NVIDIA VRAM profile and size suggestion exist; no benchmark-driven model router. |
| Remote jobs/devices | Partial | Encrypted queue, expiring one-use invites, HTTPS enforcement and Ollama worker source exist; multi-device integration/security testing remains. |
| Code sandbox | Partial | Docker runner is disabled by default; Docker/images are unavailable, so execution is untested. |
| Admin/account controls | Partial | Single owner, scrypt password, sessions, appearance and optional provider controls; no team roles or account recovery. |
| Paid services | Implemented with explicit approval gate, unverified | Off by default; enabling requires owner phrase, HTTPS endpoint, model and key. No paid call was made. |
| Android app | Source only | WebView wrapper and network policy exist; APK build/device QA are not available in this environment. |
| GitHub synchronization | Blocked on repository access | Install the GitHub connector app for clawahmed-web and grant it abshdy; then inspect branches/files before the first write. |

## Patch 001 test results

- npm test: PASS — 10 tests, 10 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.
- The first npm test command used a Windows shell glob that Node 20 did not expand; package.json was corrected to name the test file explicitly before the passing run.
- Not tested: real Ollama inference, Docker execution, browser visual/responsive QA, Android build/device QA, remote HTTPS/TLS behavior, and real multi-device worker operation.

## Patch history

- Patch 001: local-first foundation, docs, and 120-item status ledger. Committed locally on main and develop; GitHub push is pending repository access.

## Next patch

Patch 002: complete conversation management controls (rename/delete/search/export) and add focused tests. Before remote synchronization, install the GitHub connector app on clawahmed-web and grant access to abshdy so existing remote branches/files can be inspected.

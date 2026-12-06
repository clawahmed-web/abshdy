# V120 patch sequence — 120 items

The 120 entries are focused completion items. Each actual patch commit adds a PATCH-NNN.md note describing verified work, checks, unfinished items, and the next ID. The list is a plan and progress ledger, not a claim that all 120 patches are done.

Status key: [x] verified, [~] partial or pending verification, [ ] not started.

Current 3D work: inserted PATCH-027-A adds true mesh extrusion for a selected surface region, with world-millimeter height and whole-mesh STL validation. PATCH-051 edits Box dimensions, PATCH-052 edits Sphere diameters, and PATCH-053 edits Cylinder dimensions. Inserted PATCH-056-A checks local TripoSR files, starts reconstruction on photo upload when ready, keeps 2.5D relief separate, and enlarges the viewport; preview CI [47590527271](https://github.com/clawahmed-web/abshdy/actions/runs/47590527271) and OCR CI [47590527287](https://github.com/clawahmed-web/abshdy/actions/runs/47590527287) passed, with release [preview-8eb37e5bb731](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8eb37e5bb731). Original PATCH-057 adds depth-aware selection and view-plane dragging; focused mesh/UI checks passed 34/34 and CI [47591611639](https://github.com/clawahmed-web/abshdy/actions/runs/47591611639) plus OCR CI [47591611619](https://github.com/clawahmed-web/abshdy/actions/runs/47591611619) passed, with release [preview-24e2c7a8d3df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-24e2c7a8d3df). Inserted PATCH-057-A adds capped X/Y/Z plane cuts, two independently editable parts, per-part STL export, and closed-mesh checks; focused mesh/UI checks passed 38/38 and full CI [47594019993](https://github.com/clawahmed-web/abshdy/actions/runs/47594019993) plus OCR CI [47594019932](https://github.com/clawahmed-web/abshdy/actions/runs/47594019932) passed. Release [preview-e9370ee93fda](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e9370ee93fda) contains the APK, source ZIP, and checksums. Simple closed cross-sections are supported. Inserted PATCH-057-B adds undoable per-part flat color and paired OBJ+MTL export; focused checks passed 41/41, CI [47596481716](https://github.com/clawahmed-web/abshdy/actions/runs/47596481716) and OCR [47596481735](https://github.com/clawahmed-web/abshdy/actions/runs/47596481735) passed, and release [preview-0ce7736e958f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0ce7736e958f) contains the APK/source/checksums. Color is per part only; STL has no color and OBJ/MTL must stay together. Inserted PATCH-057-C adds a confirmed Windows setup script, Python/PyTorch/TripoSR import diagnostics, CUDA VRAM feedback, and smaller chunk retries before CPU fallback; focused checks passed 47/47, while loopback API validation is blocked locally by EACCES and full CI is pending. No image inference has run. General Boolean add/cut, semantic mesh separation, surface painting, texture export, and slicer/print review remain open. Next: verify PATCH-057-C in CI and on the target PC before original PATCH-058 resumes. Existing part add/remove/placement, vertex edits, sculpt brushes, surface removal/extrusion, and undo/redo remain available. PATCH-030's threat model is in [PATCH-030.md](PATCH-030.md); independent review and F-1/F-4/F-5 remain open; PATCH-050 resolves F-2 and partially mitigates F-3. PATCH-031 coding-mode guidance is documented in [PATCH-031.md](PATCH-031.md); local-model answer evaluation remains open. PATCH-032 adds a separate no-connection DBA mode; SQL and migration answer evaluation remains open. PATCH-033 adds per-run confirmation and source-labeled sandbox output; a real Docker execution remains untested. PATCH-034 verifies JavaScript Docker arguments and PATCH-035 verifies Python arguments. PATCH-036 adds an offline local isolation harness; its actual Docker run remains pending because Docker is unavailable here. PATCH-037 adds a local static SQL review and non-executed EXPLAIN templates; dialect validation and real plan output remain open. PATCH-038 adds encrypted, loopback-only PostgreSQL/MySQL profiles and rejects write mode; actual DB grants and browser checks remain open. PATCH-039 restores the browser SQL module; real query evaluation remains open. PATCH-040 records owner SQL approvals as not executed. PATCH-041 centralizes image payload validation; pixel decoding remains open. PATCH-042 verified size boundaries; inserted PATCH-042-A raised chat/stream/OCR image uploads to 20 MiB. Original PATCH-043 follows.

## Recovery and release foundation (001–010)

1. [x] Recover V1 baseline and preserve source archive.
2. [x] Add versioned V120 project structure and run scripts.
3. [x] Add dependency-free Node API and secure loopback default.
4. [~] Add responsive web shell.
5. [~] Add bilingual Arabic/English interface.
6. [x] Add resumable patch notes and truthful status reporting.
7. [x] Inspect existing remote and establish a safe main/develop branch setup (main existed; develop was created from it).
8. [~] Document per-patch Git workflow; automatic commit/push tooling remains open.
9. [x] Build a cumulative release ZIP with embedded test report, per-file SHA-256 manifest, archive SHA-256 sidecar, and in-memory entry verification.
10. [x] Restore the preserved V1 ZIP into a temporary folder, compare every restored file, and remove only that folder; final release review remains open.

## Website, chat, and persistence (011–020)

11. [~] Responsive desktop/mobile navigation.
12. [~] Chat modes and local model picker.
13. [~] Natural Egyptian Arabic system prompt.
14. [~] English system prompt and language toggle.
15. [~] Local Ollama chat adapter.
16. [x] Server-side conversation persistence.
17. [~] Rename, search and Markdown export added; archive and browser QA remain.
18. [~] New conversation and delete API tested; GitHub Actions run 47359478880 passed; browser confirmation and list-refresh review remain.
19. [x] Stream replies with stop, partial persistence, retry, and idempotency; Patch 019 tests local/provider stream errors and preserves interrupted partial output. CI passed 37/37 Node tests and built the Android preview in run 47363213613.
20. [~] Same-owner sync and context continuation are implemented; Patch 020 protects scroll and rejects stale poll results, with a second-session API test. CI passed 38/38 and built the Android preview in run 47408222159. Browser verification and multi-user roles remain open.

## Authentication and security (021–030)

21. [~] First-owner setup remains loopback-only; Patch 021 serializes concurrent attempts and verifies one persisted owner. CI passed 39/39 Node tests and built the Android preview in run 47409467943; recovery and deployment prep remain open.
22. [x] Scrypt password hashing and timing-safe verification; persisted salt/hash and correct/wrong login regression passed locally and in run 47492227731 (49/49 Node tests).
23. [x] Verify session cookie Path, HttpOnly, SameSite, lifetime, logout clearing, and Secure behavior behind a trusted HTTPS proxy; 50/50 tests and Android checks passed in run 47493936075.
24. [x] Verify same-origin writes, reject null/foreign/mismatched origins, and cover CSP plus static/API security headers; CI run 47494709009 passed 50/50 Node tests and Android checks.
25. [x] Verify per-address login lockout and window reset; server-side 8-hour session expiry now matches the cookie lifetime. GitHub Actions run 47496410224 passed 51/51 Node tests and Android checks.
26. [x] Username logins, owner-managed member accounts, and per-user access isolation; 60/60 Node tests passed in GitHub Actions run 47503370615 with backup and Android checks.
27. [x] Password change, one-time local recovery codes, generic recovery responses, and session rotation; 61/61 tests, backup and Android checks passed in CI run 47505350062.
28. [x] Add global/project owner rules, a scoped file library, and owner-only audit history/export; 68/68 tests, backup verification, Android build, and APK permission check passed in GitHub Actions run 47517371652.
29. [x] Ignore local credentials, runtime data, model weights, databases, logs, and build outputs; 69/69 tests, backup verification, Android build, and APK permission checks passed in run 47517914651. A 174-commit scan found no common credential signatures.
30. [ ] Independent security review and threat model.

## Coding and DBA (031–040)

31. [~] Multilingual coding assistant prompt.
32. [~] SQL/DBA guidance prompt.
33. [~] Explicit separation of generated code from executed code.
34. [~] Optional JavaScript container runner.
35. [~] Optional Python container runner.
36. [ ] Verify Docker no-network, read-only, resource and timeout limits.
37. [ ] Add SQL query lint/explain mode.
38. [ ] Add database connection profiles with read-only defaults.
39. [ ] Add query-plan and error analysis.
40. [ ] Add execution logs, cancellation, and approval prompts.

## Image understanding and OCR (041–050)

41. [~] JPEG/PNG/WebP payload validation unified across chat, streaming, and OCR; actual image decoding and broader malformed-file fixtures remain.
42. [x] Verified original 8 MiB chat/OCR boundary before inserted PATCH-042-A raised chat/stream/OCR to 20 MiB; the 3D route remains at 20 MiB.
43. [~] Forward image to local Ollama in normal and streamed chat; local protocol and no-persistence tests pass. GitHub Actions [run 47537122882](https://github.com/clawahmed-web/abshdy/actions/runs/47537122882) also passed APK and offline-permission checks. A real vision model and known-image quality checks are still pending.
44. [~] Local benchmark generates three decoded PNG fixtures (English/Arabic) and reports accuracy, coverage, and latency without saving model answers. Mock tests pass; a real-model evaluation is still pending.
45. [~] Harden the optional Tesseract OCR adapter; tests cover process errors, missing language data, timeout, output cap, missing executable, and temp cleanup. Real Tesseract and Arabic/English language packs are not installed.
46. [~] Four synthetic Arabic/English printed fixtures report CER/WER, exact match, coverage, and latency for high and low resolution. Windows generation passed locally; Tesseract 5.5.0 in CI run 47541853578 achieved 4/4 exact matches with CER/WER 0, 100% coverage, and 152 ms mean latency. This is not general-accuracy evidence; the 5,000-image handwriting/prescription benchmark remains separate.
47. [x] Images stay temporary in chat/OCR/3D unless the user explicitly saves a local library copy; the bilingual library note explains retention. Image integration tests verify bytes, metadata-only state, physical app-file removal, and a post-delete 404.
48. [~] Batch OCR accepts multiple images and PDFs (20 MiB per file; 10 total files/pages), renders PDF pages locally through Poppler one at a time, reports file progress, and cleans staged files. Local PDF integration tests passed 4/4 and the Node suite 130/130. OCR CI [run 47545572078](https://github.com/clawahmed-web/abshdy/actions/runs/47545572078) recognized both synthetic PDF pages with Tesseract 5.5.0; this verifies the pipeline, not general accuracy.
49. [~] Accessible chat image preview with filename alt text, keyboard removal, temporary object URL cleanup, FileReader progress, and live OCR/model processing status. The Node suite passed 130/130; manual browser, keyboard-only, screen-reader, and mobile visual review remains.
50. [~] Local-only inference is enforced across the Node server, Python preview, worker, and verification scripts. External provider setup is removed, legacy keys are erased, Ollama is loopback-only without redirects, uploaded chat images are not persisted, and request-body reads are capped and timed. Six focused Node tests, two Python tests, and the full 134/134 Node suite passed. Reverse-proxy exposure, library quotas, data-at-rest protection, body parsing before auth, and decoder-level image limits remain.

## 3D Studio and image-to-mesh (051–060)

51. [~] Box primitive editing; numeric X/Y/Z dimensions modify actual mesh geometry in millimeters. The focused editor/viewer tests passed 22/22 and full Node suite 136/136; browser/touch layout and phone review remain open.
52. [~] Sphere primitive editing; increased mesh density and added editable X/Y/Z diameters in millimeters, with closed-mesh and dimension tests. Focused tests passed 24/24; browser/touch and export review remain open.
53. [~] Cylinder primitive editing; increased to 48 radial facets and added X/Z diameter and Y height controls. Focused tests 26/26, full suite 140/140, and GitHub Actions run 47555826399 passed Node/backup/Android build/offline permission; physical browser/mobile and slicer review remain open.
54. [~] Pointer/touch orbit and camera zoom, keyboard arrows/+/-/Home, and an accessible zoom slider. Preview zoom leaves mesh/export data unchanged; Node 141/141 and Android build/offline checks pass. Corrected CI/release [run 47575057102](https://github.com/clawahmed-web/abshdy/actions/runs/47575057102) published the APK, full source ZIP, and checksums to [latest Releases](https://github.com/clawahmed-web/abshdy/releases/latest). Physical HONOR 400 Pro review remains open.
55. [~] OBJ export labels millimeters and has an independent round-trip test for asymmetric X/Y/Z dimensions, world position, multi-object names, and one-based face indexes; 27 focused mesh/OBJ tests and the full 143-test Node suite passed. GitHub Actions [run 47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) and OCR [run 47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) passed. External viewer and slicer import remain unverified.
56. [~] OBJ import is available; GLB and material preservation remain.
57. [~] Depth-aware canvas selection and drag movement for individual 3D parts; numeric axis/rotation/scale controls and vertex/surface tools remain. Focused mesh/UI checks 34/34 passed; CI [47591611639](https://github.com/clawahmed-web/abshdy/actions/runs/47591611639) and OCR [47591611619](https://github.com/clawahmed-web/abshdy/actions/runs/47591611619) passed. Manual browser/touch review remains.
Inserted PATCH-057-A: [~] Cut one closed mesh on a local X/Y/Z plane into two capped, independently editable parts and export the selected part as a validated STL. Focused tests passed 38/38; full CI 47594019993 and OCR CI 47594019932 passed, with preview-e9370ee93fda published. Hollow/nested contours and complex face cases are rejected; slicer import and print validation remain open.
58. [ ] Undo/redo and project save/load.
59. [~] Local image-to-mesh adapter and solid surface preview added; model installation, browser review, Lenovo runtime/quality and phone inference remain.
60. [~] Generated mesh validation and conditional STL export added; independent slicer and physical print review remain.

## Hardware and model routing (061–070)

61. [~] Detect CPU threads and system RAM.
62. [~] Detect NVIDIA VRAM when available.
63. [~] Low-end/balanced/high-memory profiles.
64. [~] Advisory model-size recommendation.
65. [ ] Benchmark model latency and memory use.
66. [ ] Automatic model routing across local devices.
67. [ ] Apple/AMD GPU and unified-memory detection.
68. [ ] Model-download size and disk-space checks.
69. [ ] User override and routing explanation.
70. [ ] Test recommendations across low/high hardware fixtures.

## Secure multi-device scheduler (071–080)

71. [~] One-use expiring enrollment invitation.
72. [x] Hashed device token at rest.
73. [~] HTTPS requirement for remote workers.
74. [x] Encrypted job payload/result storage.
75. [x] Job queue, claim and result API.
76. [~] Local Ollama worker client.
77. [ ] Device heartbeat/reconnect integration tests.
78. [ ] Multi-worker load, timeout, retry and cancellation.
79. [ ] Worker identity rotation and revocation tests.
80. [ ] Production TLS proxy and deployment review.

## Admin and local-only inference controls (081–090)

81. [x] Owner-only settings API.
82. [x] Owner-editable app name and accent.
83. [x] Remove paid-provider configuration and reject external inference in the local-only build; PATCH-050 tests the refusal.
84. [x] Verify prompts and images cannot reach a non-loopback model endpoint; PATCH-050 covers regular and streamed chat.
85. [x] Remove legacy provider credentials on startup; PATCH-050 migration test verifies the stored secret is erased.
86. [ ] Usage/cost limits and request budget.
87. [ ] Protect owner-controlled device-server targets from SSRF and unsafe redirects; external model providers were removed by PATCH-050.
88. [ ] Model enable/disable and routing controls.
89. [ ] Account/session/device admin dashboard.
90. [ ] Admin audit history and export.

## Android and web installability (091–100)

91. [~] Android Studio WebView project source.
92. [~] Configurable backend URL.
93. [~] Restrict cleartext to emulator gateway.
94. [ ] Gradle wrapper scripts and checksum.
95. [ ] Build debug APK.
96. [ ] Android emulator smoke test.
97. [ ] Physical-device HTTPS test.
98. [~] PWA manifest and shell cache.
99. [ ] Offline/online behavior tests.
100. [ ] Accessibility and small-screen QA.

## Testing, docs, packaging, and sync (101–120)

101. [x] Node API syntax and integration tests; patches 001–011 passed, including archive integrity, continuation, and restore coverage.
102. [x] Owner setup/login/logout and repeated-failure throttling tests.
103. [x] Conversation persistence/restart test.
104. [x] Tests reject external inference and verify legacy provider secrets are erased.
105. [x] Exact size boundary, MIME/Base64/signature rejection across chat, stream, and OCR, no provider invocation on rejected inputs, and non-persistence verified using mocks; real image/OCR accuracy remains separate.
106. [x] Scheduler authorization/encryption tests.
107. [~] Sandbox-disabled test passes; runtime/limit behavior still needs Docker.
108. [ ] Frontend browser smoke tests.
109. [ ] Arabic/English UI review.
110. [ ] Android build/test report.
111. [x] README and AGENTS instructions.
112. [x] Changelog and project status.
113. [~] Original patch notes 001–014 are recorded; future patch notes remain. Inserted suffixes are documented separately.
114. [ ] Verify 120 checklist statuses against tests.
115. [x] Inspect remote first; preserve existing main and create develop from its baseline.
116. [x] Preserve the existing README and add project files without replacing remote content.
117. [~] Upload each verified original patch to develop as a separate commit; original patches 001–014 are recorded separately, and work continues through patch 120. Inserted suffixes remain separate.
118. [ ] Review and merge the completed release to main.
119. [x] Build cumulative archive and test-results report; checkpoint 011 created and verified.
120. [~] Checkpoint ZIP, SHA-256 manifest/sidecar, preserved backup entry, and temporary restore drill are verified; final V120 release review remains.

## Completed patch notes

- PATCH-001.md — passed local Node integration and syntax checks; see limitations in the note.
- PATCH-002.md — rename/delete API tests pass; sidebar search/export need browser verification.
- PATCH-003.md — streaming, cancellation and retry tests pass; live model/browser checks remain open.
- PATCH-004.md — same-owner cross-session sync is tested; multi-account isolation remains open.
- PATCH-005.md — project chats, related-chat recall, scoped rules, and file library pass API integration checks; browser review and document extraction remain open.
- PATCH-006.md — local OCR route and review-before-send control pass mocked integration checks; real Tesseract and Arabic/English accuracy remain open.
- PATCH-007.md — editing/deleting project library rules and deleting stored files with cleanup pass API integration tests.
- PATCH-008.md — repeated sign-in failures are throttled by source address; distributed rate limits remain open.
- PATCH-009.md — cumulative ZIP, embedded test report, SHA-256 file manifest, archive sidecar, and CRC/hash validation are implemented; backup restoration remains open.
- PATCH-010.md — recognizable context-limit errors prompt a bilingual continuation action; the new same-project chat receives bounded recent messages while the original remains unchanged.
- PATCH-011.md — safely restores the original V1 archive to a unique temporary folder, compares each extracted file, rejects traversal paths, and removes its own temporary output.
- PATCH-012.md — exact image-size boundary coverage and source repair; 22/22 Node tests passed on the isolated ChatGPT branch; develop reconciliation remains open.
- PATCH-013.md — 22 Node tests and four real Tesseract printed fixture checks passed. See HANDWRITING_OCR_PLAN.md for owner-requested extended benchmark.
- PATCH-014.md — unified image payload validation across regular chat, streaming chat, and OCR; local 28/28 tests and [GitHub Actions run 47343486869](https://github.com/clawahmed-web/abshdy/actions/runs/47343486869) passed.
- PATCH-015.md — adds loopback-only Ollama smoke verification and mocked regressions; run 47355570313 passed 31/31 Node tests and Android checks. Real local inference on the owner's laptop remains open.
- PATCH-016.md — recovers a complete interrupted JSON snapshot and checks 12 concurrent writes; run 47357005331 passed 33/33 Node tests and Android checks.
- PATCH-017.md — adds owner-scoped archive/restore; run 47358386704 passed 34/34 Node tests and Android checks. Browser review remains open.
- PATCH-018.md — tests deletion of only the selected conversation while preserving a sibling; run 47359478880 passed CI. Browser list refresh remains open.
- PATCH-019.md — surfaces local/provider stream failures and preserves interrupted partial replies; run 47363213613 passed 37/37 Node tests and Android checks.
- PATCH-020.md — tests same-owner refresh, stale-response protection, and scroll preservation; run 47408222159 passed 38/38 Node tests and Android checks. Browser QA and multi-user roles remain open.
- PATCH-021.md — serializes first-owner setup attempts; run 47409467943 passed 39/39 Node tests and Android checks. Account recovery and cross-process races remain open.
- PATCH-022.md — verifies the persisted Scrypt salt/digest and correct/wrong password behavior; local suite passed 49/49 and [run 47492227731](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731) passed Node, backup, Android build and permission checks.
- PATCH-050.md — enforces local-only inference across the server, Python preview, worker, and verification scripts; removes legacy provider settings, rejects remote Ollama hosts and redirects, and caps/times concurrent request-body reads. Full local Node suite passed 134/134, with six focused Node tests and two Python tests. Preview CI [run 47552137629](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629) and OCR CI [run 47552137613](https://github.com/clawahmed-web/abshdy/actions/runs/47552137613) passed; broader security findings and browser review remain open.
- PATCH-051.md — adds editable Box dimensions in millimeters, preserving mesh topology and affecting exports. Focused editor/viewer tests passed 22/22 and the Node suite 136/136; CI [run 47553839792](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792) passed.
- PATCH-052.md — raises Sphere geometry density and adds editable axis diameters in millimeters; focused tests passed 24/24, full Node suite 138/138, and CI [run 47554811963](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963) passed.
- PATCH-053.md — raises Cylinder radial segments, adds editable dimensions, and checks caps and OBJ indexes; focused mesh editor/viewer tests passed 26/26. Full-suite CI and browser/touch review remain open.
- PATCH-055.md — adds OBJ millimeter annotation and bilingual UI guidance; independent round-trip coverage passed 27/27 focused and 143/143 full Node tests. CI [run 47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) and OCR [run 47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) passed. External viewer and slicer validation remain open.
- PATCH-056.md — imports editable GLB parts and OBJ/MTL material groups; displays base-color colors and retains embedded GLB texture bytes. Focused tests passed 39/39; CI is pending. Texture mapping and real-model/slicer review remain open.
- PATCH-056-A.md — checks local TripoSR file readiness without exposing paths; starts full reconstruction after photo upload when ready and keeps relief opt-in. Readiness tests passed 2/2 and UI checks 4/4; local API integration hit loopback `EACCES`, so CI and real inference remain pending.
- PATCH-055-A.md — removes static browser password validation from first-owner setup; validation is applied only for sign-in, and setup sends no password. Focused UI/owner tests passed 3/3 and full Node tests passed 143/143. CI [run 47581574298](https://github.com/clawahmed-web/abshdy/actions/runs/47581574298) and OCR [run 47581574286](https://github.com/clawahmed-web/abshdy/actions/runs/47581574286) passed; release [preview-ff49c08853b5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ff49c08853b5) is available. Manual browser review remains open.

## Inserted patch notes

- PATCH-013-B.md — OCR benchmark manifest tooling now requires stable parent-document IDs and prevents writer/document overlap across train/validation/test splits. the manifest regression and full CI passed in [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557) (Node suite 28/28). Dataset acquisition and the 5,000-image run remain open.
- PATCH-013-F.md — local Android image/OCR/vision preview; Android CI tests, APK build, and offline-permission check passed. Real on-device model inference remains open. Inserted-patch status and prior 013-A through 013-E evidence are tracked in `INSERTED_PATCHES.md`.

- PATCH-013-A.md — added an HONOR 400 Pro-targeted optional text-model guide and text-only image-task guard; CI run 47354090986 passed Android tests/build and no-Internet-permission verification; physical phone inference and offline validation remain open.

- PATCH-015.md — adds a loopback-only real Ollama chat smoke command and mocked regression tests; [GitHub Actions run 47355570313](https://github.com/clawahmed-web/abshdy/actions/runs/47355570313) passed 31/31 Node tests and the Android preview checks. Actual Ollama inference on the owner's laptop remains open.

- PATCH-016.md — hardens atomic JSON persistence with recovery from a complete interrupted temp snapshot and tests 12 concurrent conversation writes; [GitHub Actions run 47357005331](https://github.com/clawahmed-web/abshdy/actions/runs/47357005331) passed 33/33 Node tests and Android checks.

- PATCH-017.md — adds owner-scoped reversible archive/restore plus a separate archived list; [GitHub Actions run 47358386704](https://github.com/clawahmed-web/abshdy/actions/runs/47358386704) passed 34/34 Node tests and Android preview checks. Browser QA remains pending.

- PATCH-018.md — verifies permanent deletion removes only the selected chat from saved storage, preserves a sibling, and rejects repeated deletion; browser UI review remains open.
- PATCH-022-A.md — private browser-only photo-to-2.5D relief and STL preview; inserted PATCH-022-C raises its limit to 20 MiB and replaces the wireframe with filled shaded faces. Owner live interaction and slicer/printer checks remain open.

- PATCH-022-B.md — local TripoSR route with a 20 MiB 3D image cap, safe OBJ handling, solid depth-tested surface preview and conditional STL; full CI passed in run 47488134670, with real browser/model/device checks still open.

- PATCH-022-C.md — private Site repair: filled shaded relief preview and 20 MiB upload limit; deployment and a mocked boundary/render smoke check passed. Owner interaction and true 360-degree reconstruction remain open.
- PATCH-025-A.md — adds a web multi-part editor with per-part transforms, add/remove/duplicate, OBJ import/export, and checked whole-scene STL. Local tests and [GitHub Actions run 47499809214](https://github.com/clawahmed-web/abshdy/actions/runs/47499809214) pass 56/56 plus Android checks; browser interaction and real TripoSR inference remain open.
- PATCH-025-C.md — adds surface subdivision, raise/lower/smooth brushes, selected-triangle removal, and undo/redo. Local mesh tests 12/12 and full suite 65/65; [GitHub Actions run 47508930980](https://github.com/clawahmed-web/abshdy/actions/runs/47508930980) passed Node, backup, Android, and APK permission checks. Browser review stopped at owner setup before credentials were entered.
- PATCH-054-B.md — temporarily removes the password field from first-owner setup while keeping setup loopback-only, single-use, and normal sign-in password-protected. Full Node suite 142/142 and recovery integration passed locally and in GitHub Actions [run 47576978216](https://github.com/clawahmed-web/abshdy/actions/runs/47576978216); backup, Android, offline-permission, OCR, and release checks passed. Release [preview-028db002f065](https://github.com/clawahmed-web/abshdy/releases/tag/preview-028db002f065) contains the full source ZIP, APK, and checksums.

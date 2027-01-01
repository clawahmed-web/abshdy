## PATCH-101 — responsive shell and accessibility contracts (candidate; exact-head CI pending)

Adds Node source-level contracts for the device-width viewport, semantic shell landmarks, visible keyboard focus, tablet/phone/narrow-phone breakpoints, reduced-motion handling, dialog semantics and live status regions. Does not claim browser rendering or manual device QA. See [PATCH-101.md](PATCH-101.md).

## PATCH-100 — accessible bilingual network-mode status (exact-head CI verified)

Adds concise bilingual network-mode dialog copy and explicit screen-reader descriptions for unavailable, offline and online-tools states. The dashboard exposes the network state separately from visual text; the dialog retains scrollable message behavior on small screens. Two JVM tests cover copy and state descriptions. TalkBack, font scaling, RTL and physical narrow-screen review remain open. See [PATCH-100.md](PATCH-100.md).

## PATCH-099 — offline/online transition tests (exact-head CI verified)

Adds a testable master-mode transition that clears the direct-web and peer-bridge grants on Offline selection, then proves returning Online does not silently restore them. The actual Offline button uses the same transition helper and retains active request cancellation/peer disconnect. Six JVM tests cover unavailable builds, independent grants, session reset and labels. Exact-head Android CI run 53167216181 passed Node and Android preview builds, including APK checks. No physical handset QA claimed.

## PATCH-098-F1 — worker lease restart test reconciliation (candidate; CI pending)

Fixes four exact-head Node failures: stale owner sessions after restart, null-vs-undefined persisted metadata, and a test that incorrectly expected plaintext for an encrypted worker result. Tests now re-authenticate, use nullish assertions for optional fields, and verify authenticated API decryption while preserving encrypted storage. Signal tests passed on PATCH-098; F1 exact-head CI pending.

## PATCH-098 — worker signal integration CI repair (candidate; CI pending)

Reworks spawned-process signal tests to use an IPC-controlled fixture after PATCH-097's Node job timed out on both SIGINT and SIGTERM cases. Also removes a duplicated boundary test and asserts oversized diagnostic input remains unchanged. Exact-head CI pending; no local execution claimed.

## PATCH-097 — owner metadata boundary (candidate; CI pending)

Adds a deterministic exact-16-KiB valid owner-record regression alongside PATCH-096's oversized rejection. Read-only diagnostics and no automatic stale-lock recovery remain unchanged.

## PATCH-087 — worker lease HTTP integration (candidate; CI pending)

The scheduler returns a lease ID and expiry with claimed jobs. Result submission requires that current lease; missing/expired/stale lease IDs receive HTTP 409. Worker success and error paths forward the lease ID. Persistence failures restore the pre-mutation job snapshot. Single-process only; no multi-process guarantee.

# V120 patch sequence — 120 items

The 120 entries are focused completion items. Each actual patch commit adds a PATCH-NNN.md note describing verified work, checks, unfinished items, and the next ID. The list is a plan and progress ledger, not a claim that all 120 patches are done.

Status key: [x] verified, [~] partial or pending verification, [ ] not started.

See [PATCH-065.md](PATCH-065.md) and inserted [PATCH-065-A.md](PATCH-065-A.md) through [PATCH-065-R.md](PATCH-065-R.md) for implementation, checks, and remaining verification.

Current 3D focus: one real TripoSR CPU reconstruction has passed on Windows, with 2.5D relief available separately. The editor supports surface/vertex shaping, per-part and face colors, arbitrary-plane cuts, 2–12 capped pieces, Boolean union/subtract/intersect, simple planar-hole repair, project save/load with undo/redo, generated-part print checks, multi-object 3MF color export, separate validated STL files in one ZIP, printer-bed fit checking, orientation suggestions and application, and centered/corner bed placement for the selected part. Windows TripoSR setup offers a CPU PyTorch option and a prebuilt CPU extractor. No slicer import/color check or physical print has run; keep 3D first, then OCR, then chat.


## Latest inserted 3D patch

[PATCH-065-R](PATCH-065-R.md) fixes Windows startup and OBJ export and records a real CPU reconstruction. The chair sample exported as three closed pieces that fit the entered build volume. 25/25 focused local tests and JavaScript and PowerShell syntax checks passed. [CI 47651011704](https://github.com/clawahmed-web/abshdy/actions/runs/47651011704), [OCR 47651011683](https://github.com/clawahmed-web/abshdy/actions/runs/47651011683), and [Preview preview-bb0cbf64a7f2](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bb0cbf64a7f2) passed. This is one public test photo on the Windows verification host. Lenovo and phone performance, desktop slicer import, and physical printing remain to be verified.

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
Inserted PATCH-065-A/B/C/D/E/F: [~] Face colors, flexible cuts, multiple printable parts, Boolean solids, planar-hole repair, and honest per-generated-part print status are implemented. PATCH-065-G adds bounded multi-part 3MF export with per-face colors; CI [47619651797](https://github.com/clawahmed-web/abshdy/actions/runs/47619651797), OCR [47619651859](https://github.com/clawahmed-web/abshdy/actions/runs/47619651859), and preview [preview-b08a140dfd7d](https://github.com/clawahmed-web/abshdy/releases/tag/preview-b08a140dfd7d) passed. Slicer and physical print checks remain open. PATCH-065-F focused tests passed 73/73; CI [47618005257](https://github.com/clawahmed-web/abshdy/actions/runs/47618005257), OCR [47618005279](https://github.com/clawahmed-web/abshdy/actions/runs/47618005279), and code preview [preview-e5199c53e6e6](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e5199c53e6e6) passed. Real inference, browser/device review, slicer import, and physical printing remain open. PATCH-065-H adds separate validated STL files in one ZIP; focused tests 80/80, CI [47620938069](https://github.com/clawahmed-web/abshdy/actions/runs/47620938069), OCR [47620938222](https://github.com/clawahmed-web/abshdy/actions/runs/47620938222), and preview [preview-68264ed5a4c4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-68264ed5a4c4) passed. Slicer and print checks remain open.
58. [ ] Undo/redo and project save/load.
59. [~] Local image-to-mesh adapter and solid surface preview added; Windows setup is improved. CI [47600723338](https://github.com/clawahmed-web/abshdy/actions/runs/47600723338), OCR [47600723415](https://github.com/clawahmed-web/abshdy/actions/runs/47600723415), and release [preview-1000fe30a259](https://github.com/clawahmed-web/abshdy/releases/tag/preview-1000fe30a259) passed. Model weights are not installed here; browser review and a real image inference/runtime/quality check on the Lenovo remain.
60. [~] Added selected-part world X/Y/Z millimeter dimensions, triangle count, and volume reporting; STL export is blocked for open meshes. Focused tests passed 37/37; CI [47602543917](https://github.com/clawahmed-web/abshdy/actions/runs/47602543917), OCR [47602543962](https://github.com/clawahmed-web/abshdy/actions/runs/47602543962), and preview [preview-466301e89f1a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-466301e89f1a) passed. Slicer import and physical print remain unverified.

Inserted [PATCH-068-H2](PATCH-068-H2.md): [~] Encrypted transfer and prefix-safe merge; CI pending.

Inserted [PATCH-068-H1](PATCH-068-H1.md): [~] Manual cross-device chat transfer; CI pending.

Inserted [PATCH-068-G6](PATCH-068-G6.md): [~] TLS fixture integration QA; CI passed, physical QA pending.

Inserted [PATCH-068-G5](PATCH-068-G5.md): [~] Capability-aware route selection and local fallback; CI/device QA pending.

Inserted [PATCH-068-G4](PATCH-068-G4.md): [~] One public Android APK, session-offline master gate; CI/device QA pending.

Inserted [PATCH-068-G3](PATCH-068-G3.md): [~] Scoped app intents, per-action consent and metadata audit; candidate CI passed; device QA pending.

Inserted [PATCH-068-G2](PATCH-068-G2.md): [~] HTTPS peer capability/task protocol and temporary pairing; candidate CI passed, real peer QA pending.

Inserted [PATCH-068-G1A](PATCH-068-G1A.md): [~] Confirmed article excerpts and local draft handoff; candidate CI passed, live QA pending.

Inserted [PATCH-068-G1](PATCH-068-G1.md): [~] Isolated Connected APK and opt-in direct Wikipedia lookup; CI passed; live provider/device pending.

Inserted [PATCH-068-D6](PATCH-068-D6.md): [~] Browser QA, responsive/auth/offline fixes; candidate CI passed; physical Android QA pending.

Inserted [PATCH-068-D5](PATCH-068-D5.md): [~] Web Home dashboard and avatar appearance; candidate CI passed; browser QA pending.

Inserted [PATCH-068-D4](PATCH-068-D4.md): [~] Settings center, privacy switches, voice preference, browser search and manual ChatGPT/app handoff; CI passed; device QA pending.

Inserted [PATCH-068-D3C](PATCH-068-D3C.md): [~] Android sharing, ChatGPT launch, HTTPS browser and installed app launcher; CI verified, device QA pending.

Inserted [PATCH-068-D3B](PATCH-068-D3B.md): [~] AI Hub local roster; CI verified, device QA pending. [PATCH-068-G plan](PATCH-068-G-PLAN.md): [ ] Secure external assistant integration.

Inserted [PATCH-068-D3A](PATCH-068-D3A.md): [~] Bundled default text model and Send setup; CI verified, device validation pending.

Inserted [PATCH-068-D3](PATCH-068-D3.md): [~] Character poses, touch, size, placement and motion speed; CI verified, device QA pending.

Inserted [PATCH-068-D2](PATCH-068-D2.md): [~] Home dashboard and four-page navigation; CI verified, physical QA pending.

Inserted [PATCH-068-D1](PATCH-068-D1.md): [~] Chat bubbles, themes, keyboard layout and live customization; CI verified; physical QA pending.

Inserted [PATCH-068-D](PATCH-068-D.md): [~] Native interactive character and compact UI; CI verified; physical QA pending.

Inserted [PATCH-068-C1](PATCH-068-C1.md): [~] Full camera and consented one-shot screen capture; CI verified; device verification pending.

Inserted [PATCH-068-C](PATCH-068-C.md): [~] Camera preview and user-selected screenshot local vision; CI and APK verified; device verification pending.

Inserted [PATCH-068-B](PATCH-068-B.md): [~] Explicit local Android commands; CI/APK verified; device acceptance pending.

Inserted [PATCH-068-A](PATCH-068-A.md): [~] Android local voice foundation; CI and APK verified; physical speech verification pending. Original numbering unchanged.

## Hardware and model routing (061–070)

61. [~] CPU/RAM reporting considers Linux cgroup v1/v2 limits, nested process paths, and visible Windows/system resources; the API exposes effective RAM and CPU limits. Focused hardware/mesh/print tests passed 42/42; CI [47603703176](https://github.com/clawahmed-web/abshdy/actions/runs/47603703176), OCR [47603703157](https://github.com/clawahmed-web/abshdy/actions/runs/47603703157), and preview [preview-634e91e42906](https://github.com/clawahmed-web/abshdy/releases/tag/preview-634e91e42906) passed. Cgroup cases are simulated and Lenovo measurements remain open.
62. [~] NVIDIA memory parsing converts nvidia-smi MiB to GiB and leaves failed/missing probes unknown; multiple cards are not added together. Focused hardware/mesh/print tests passed 44/44; CI [47604210290](https://github.com/clawahmed-web/abshdy/actions/runs/47604210290), OCR [47604210237](https://github.com/clawahmed-web/abshdy/actions/runs/47604210237), and preview [preview-0e67846708d5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0e67846708d5) passed. No target-GPU measurement or TripoSR inference was run.
63. [~] Host-RAM model profiles are separate from image-to-3D VRAM readiness. A 4 GB GPU is below TripoSR's approximate 6 GB reference even with 16 GB host RAM; 6 GB or more does not guarantee inference. The focused 3D/hardware suite passed 80/81; its sole failure was a loopback API call blocked by Windows EACCES. Hardware/UI checks passed 18/18 and syntax checks passed. CI [47606237453](https://github.com/clawahmed-web/abshdy/actions/runs/47606237453), OCR [47606237490](https://github.com/clawahmed-web/abshdy/actions/runs/47606237490), and preview [preview-279ce44ca0db](https://github.com/clawahmed-web/abshdy/releases/tag/preview-279ce44ca0db) passed. No target GPU or inference was tested.
64. [x] The status API reports the recommendation basis, approximate byte ceiling, reserved headroom, and advisory flag; it selects the largest installed model below 80% of detected NVIDIA VRAM or 35% of effective system RAM. Hardware helper tests passed 10/10; CI [47607164682](https://github.com/clawahmed-web/abshdy/actions/runs/47607164682), OCR [47607164662](https://github.com/clawahmed-web/abshdy/actions/runs/47607164662), and preview [preview-0b3af6a1381e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0b3af6a1381e) passed. The local API test was blocked by Windows loopback EACCES; no latency or inference guarantee is implied.
65. [~] TripoSR reads total CUDA VRAM and begins with chunk 32 below 4 GB or 64 then 32 from 4 to under 6 GB before CPU fallback; other profiles keep the prior descending sequence. Successful reconstruction reports elapsed model-command time in the 3D UI. Focused runner tests passed 6/6 and 3D UI tests 11/11; CI [47608918556](https://github.com/clawahmed-web/abshdy/actions/runs/47608918556) passed 198/200 Node tests (2 skipped), Android and package checks; OCR [47608918574](https://github.com/clawahmed-web/abshdy/actions/runs/47608918574) passed; preview [preview-3f740169e3e5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3f740169e3e5) was published. No model inference or peak GPU memory measurement ran, so repeated timing and real-device memory benchmarking remain open.
66. [~] [Automatic local text job routing](PATCH-066.md) selects an online enrolled worker with a compatible installed model, an advisory memory fit, and a shorter queue. Focused tests 3/3, loopback worker smoke, CI, OCR, and Preview passed. Physical multi-device inference remains open.
67. [~] [Apple and AMD graphics reporting](PATCH-067.md) distinguishes Apple Silicon unified memory and driver-reported AMD VRAM. AMD Windows adapter detection and the existing NVIDIA path are covered. Focused tests 14/14, CI, OCR, and preview passed. Physical Apple/AMD checks remain open.
68. [~] [TripoSR model size and disk-space check](PATCH-068.md) blocks the Windows model download when space is insufficient and reuses files matching official SHA-256. Node tests 15/15, Windows fixtures, actual checkpoint reuse, CI, OCR, and preview passed. Other model download flows remain open.
69. [~] الاختيار اليدوي للموديل يُحفظ محليًا في المتصفح ويظل له أولوية على الترشيح، مع عرض أساس الترشيح وهامش الأمان وزر للعودة إليه. اختبارات الوحدة مضافة؛ مراجعة واجهة فعلية ما زالت مطلوبة.
70. [~] PATCH-070 adds low-RAM, low/high-VRAM, VRAM-priority, exact-fit/one-byte-over, unknown-resource and malformed-model fixtures; exact-head CI and real-device measurements remain pending.

## Secure multi-device scheduler (071–080)

71. [~] One-use expiring enrollment invitation.
72. [x] Hashed device token at rest.
73. [~] HTTPS requirement for remote workers.
74. [x] Encrypted job payload/result storage.
75. [x] Job queue, claim and result API.
76. [~] Local Ollama worker client.
77. [~] Device heartbeat retry/reconnect scheduler and loopback HTTP tests; full worker-process/task-retention test remains.
78. [~] Concurrent worker poll regression proves one-time delivery to a single poll; fleet load, timeout, retry and cancellation remain open.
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
99. [x] Offline/online behavior tests; six JVM policy cases passed in exact-head CI run 53165673953, including strict no-INTERNET and unified APK checks.
100. [~] Bilingual network-mode copy and screen-reader descriptions added with JVM coverage in PATCH-100; TalkBack, font scaling, RTL and physical small-screen QA remain.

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


G6 verification: Develop [49675952386](https://github.com/clawahmed-web/abshdy/actions/runs/49675952386) passed Node (257 passed, 2 skipped, 0 failed), both Android builds and unified APK publication. Real loopback TLS fixture test 158 passed. [Chromium 49675952389](https://github.com/clawahmed-web/abshdy/actions/runs/49675952389) and [OCR 49675952318](https://github.com/clawahmed-web/abshdy/actions/runs/49675952318) passed. [Unified release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ca827b261fec) includes a 397,259,947-byte APK. Physical handset, live Wikipedia and actual third-party assistant compatibility remain unverified; no automatic ChatGPT app integration.


## PATCH-071 — one-time device invitation lifecycle hardening (candidate)

- Centralize invitation hashing, expiry checks, single-use claiming, and revocation in `lib/device-invites.mjs`. Only SHA-256 hashes are stored; comparisons use constant-time equality.
- Enrollment claims an invite synchronously before its first await, so concurrent requests in one server process cannot both claim it. If persistence fails, the in-memory device and claim are rolled back.
- Add owner-only `POST /api/admin/device-invites/revoke` accepting the raw invite token; it revokes only an active, unused, unexpired invite and persists the change. The raw token is never stored.
- Focused tests cover hash-only storage, exactly-once consumption, 32 concurrent claims, expiry boundary, malformed tokens/records, revocation, and used-invite rejection.
- This remains a candidate until exact-head CI and route-level owner/unauthorized/persistence-failure tests pass. No multi-process transaction guarantee is claimed; deployments must remain single-writer unless storage locking is added.


- PATCH-071 follow-up: recovered the serialized store-save queue after a failed atomic write and added integration fault injection for enrollment/revocation rollback plus successful retry. Baseline CI 51069902395 (Node, backup, Android) and Chromium 51069902397 passed before this follow-up; exact-head CI for the new regression is pending. Multi-process transaction safety remains open.

- PATCH-071 follow-up: fixed zero-valued used/revoked timestamp handling in the shared invitation lifecycle helper and added boundary tests. Exact-head CI for this latest change is pending; the earlier save-queue recovery/fault-injection CI passed Node and Android, with Chromium pending for that earlier follow-up SHA.

## PATCH-073 — trusted reverse-proxy and worker URL guard (candidate)

- Do not trust `X-Forwarded-Proto` merely because `ABSHDY_TRUST_PROXY=true`: that setting now trusts loopback peers only. Non-loopback proxies must be listed as exact comma-separated peer IPs.
- Require one unambiguous `X-Forwarded-Proto: https` value from a trusted peer; reject comma-separated chains and untrusted senders.
- Apply one shared worker-server URL policy to enrollment and the worker runtime: remote hosts require HTTPS; HTTP is limited to explicit loopback names/addresses; embedded credentials and URL paths/query/fragments are rejected, and worker-to-server requests refuse redirects to prevent credential/body forwarding.
- Automated unit tests cover proxy allowlists, loopback trust, spoofed forwarded headers, protocol ambiguity, worker HTTP/HTTPS policy, IPv6 loopback, and malformed origins, and redirect rejection before credentials or bodies reach the redirect target.
- Existing TLS bridge integration tests exercise certificate validation with a generated CA fixture. A live reverse-proxy deployment with a publicly trusted certificate remains an operator verification item.


## PATCH-077 — worker heartbeat routing-profile regression (partial)

- Added integration coverage for authenticated heartbeat persistence and routing-profile normalization, including duplicate/invalid model metadata, byte-count validation, bounded capabilities, and ignored fields.
- Exact-head CI pending. Worker process reconnect/retry after network loss remains open; no live worker or physical-device test is claimed. See [PATCH-077.md](PATCH-077.md).


## PATCH-077 follow-up — worker heartbeat recovery

- Extracted the worker heartbeat scheduler into `lib/worker-heartbeat.mjs`. It sends immediately, schedules the normal cadence after success, retries transient failures after 5 seconds, prevents overlapping requests, and cancels future attempts on stop.
- Integrated the scheduler into `workers/ollama-worker.mjs`; failed scheduler heartbeats are no longer swallowed until the next fixed 20-second interval.
- Added real loopback HTTP tests using the production `workerFetch` wrapper for a 503-then-success recovery, single-flight behavior when requests are slow, and cancellation of a pending retry.
- This remains a controlled scheduler/HTTP fixture, not a spawned full worker process, a second device, live Ollama, or a physical handset.
- Exact-head CI for this follow-up is pending. Continue PATCH-077 with worker-process lifecycle coverage only if a safe injectable entry point can be added without triggering token-file reads on import; then proceed to PATCH-078.


## Latest worker patch

[PATCH-079](PATCH-079.md) adds owner-only device credential rotation. A fresh bearer token is returned once, only its SHA-256 hash is persisted, old credentials are rejected, and queued/running jobs for that device are failed. Persistence failure rolls back the in-memory change. Exact-head CI pending; no physical worker test is claimed.


## PATCH-080 — production TLS/proxy deployment review

Adds deploy/nginx/abshdy.conf.example, docs/PRODUCTION_DEPLOYMENT.md, and static checks for HTTPS redirection, TLS listeners, overwritten forwarding headers, loopback-only upstream, and unbuffered streams. This does not prove a live deployment, public certificate, DNS, firewall, external worker, backup restore, or secret-manager integration. See patches/PATCH-080.md.


- PATCH-080 exact-head CI: `ce9983f42243d41ab3066a8cb1de9e779d43b09b`, V120 run [51356914450](https://github.com/clawahmed-web/abshdy/actions/runs/51356914450) passed Node (300 total; 298 passed, 0 failed, 2 skipped), syntax, backup restore and source packaging; Android debug/unified build, bundled model, permission and unified identity checks passed. Static Nginx config assertions only; no live deployment or public certificate is claimed.


- PATCH-081 candidate: extracted an injectable worker runtime and made the CLI entrypoint safe to import; added controlled scheduler retry/job completion/model failure/heartbeat shutdown/redirect/import-safety tests. Exact-head CI pending; no spawned worker process or live remote worker is claimed.


## PATCH-082 — pre-aborted worker shutdown

- The injected worker runtime now handles an already-aborted signal as a no-op shutdown: no online log, heartbeat startup, or scheduler request.
- Regression tests also verify that the worker's long polling delay resolves promptly after cancellation. No physical worker or live Ollama test is claimed.


## PATCH-084 — graceful process shutdown

[~] The worker CLI now converts SIGINT/SIGTERM into the runtime AbortSignal and removes process listeners after shutdown. EventEmitter unit tests cover both signal names and cleanup. OS-level process delivery and real worker/Ollama operation remain unverified; exact-head CI pending. See [PATCH-084.md](PATCH-084.md).


## PATCH-085 — spawned-process signal integration (candidate; CI pending)

- Adds `test/worker-process-signals.integration.test.mjs`, which launches a real Node child process, waits for handler readiness, sends SIGINT and SIGTERM, and verifies AbortSignal cleanup and clean exit.
- POSIX signal integration only; the cases skip on Windows. This is a controlled child fixture, not a spawned production worker, live Ollama, scheduler or handset test.
- Exact-head CI pending. See [PATCH-085.md](PATCH-085.md).


## PATCH-086 — worker job lease state machine

[~] Added an isolated pure lease state machine and tests for claim, bounded expiry, reclaim, stale owner rejection, and terminal cleanup. It is not yet connected to `/api/devices/next` or result submission; production lease recovery remains open. Exact-head CI pending.


## PATCH-088 — HTTP lease expiry regression (candidate)

- Adds a loopback HTTP test with a short lease duration. The first claim expires; a later poll receives a fresh lease; the old lease is rejected with HTTP 409 and the new lease completes the job.
- Uses the temporary test store and enrolled fixture device. No external worker, live Ollama, multi-process server or physical handset is involved.
- Exact-head CI pending. See [PATCH-088.md](PATCH-088.md).


## PATCH-089 — worker lease persistence rollback (candidate; exact-head CI pending)

- Adds an HTTP regression for a failed lease claim write: the job remains queued and a later poll can claim it.
- Adds a failed result-completion write regression: the job remains running with its original lease, no result is committed, and a later result retry succeeds.
- Uses the existing temporary store and enrolled test worker. No multi-process, live Ollama, remote worker, or handset behavior is claimed.
- Exact-head CI pending. See [PATCH-089.md](PATCH-089.md).

- PATCH-090 — adds an HTTP integration regression for a claimed worker lease surviving an orderly server restart, preventing duplicate redelivery and permitting completion with the original lease ID. Exact-head CI pending; no crash/power-loss or multi-process guarantee is claimed.


## PATCH-091 — expired worker lease reclaim after restart (candidate)

- Adds a loopback HTTP regression that expires a persisted running lease while the server is stopped, restarts against the same data directory, and verifies a new lease is issued.
- Rejects the old lease result with HTTP 409 and accepts completion with the replacement lease.
- Uses deterministic mutation of the isolated temporary store; no crash/power-loss, cross-process, live Ollama, remote worker or physical handset guarantee is claimed.
- Exact-head CI pending. See [PATCH-091.md](PATCH-091.md).

## PATCH-092 — single-writer data directory protection (candidate)

- Adds an exclusive lock directory before server startup so only one process can open an Abshdy data directory at a time.
- A second server fails closed; lock release checks a random owner token and completes before the close callback.
- Tests cover lock contention, idempotent release, changed-owner refusal, reacquisition, and HTTP server duplicate-start rejection.
- Crash leftovers are not auto-stolen. Verify no process is using the directory before manually removing `.abshdy-server.lock`.
- Single-writer guard only; no distributed transaction, multi-writer, network filesystem, crash durability, live worker, or handset claim. Exact-head CI pending. See [PATCH-092.md](PATCH-092.md).


## PATCH-093 — startup lock cleanup regression (candidate)

- Keep synchronous app construction inside the startup try/catch so initialization errors cannot strand the acquired lock.
- Added an isolated integration test that reserves a loopback port, expects EADDRINUSE, confirms .abshdy-server.lock was removed, then starts successfully against the same data directory after the port is released.
- Exact-head Node, backup/source packaging, Android and Chromium checks pending. No crash recovery, stale-lock stealing, multi-writer, network-filesystem, live worker or handset claim. See PATCH-093.md.


## PATCH-094 — incomplete lock metadata fails closed (candidate)

- Treat EEXIST from lock-directory creation as contention; preserve other acquisition errors.
- If owner metadata cannot be written, retain the incomplete lock rather than risk deleting a replaced directory.
- Added fault-injection coverage for fail-closed reacquisition and explicit operator cleanup.
- Exact-head Node, backup/source packaging, Android and Chromium checks pending. See [PATCH-094.md](PATCH-094.md).

## PATCH-095 — read-only lock inspection (candidate)

Adds a read-only diagnostic that classifies lock metadata without removing it, exposing its token, or guessing whether a PID is alive. Includes filesystem regression tests. Exact-head CI pending; manual operator review remains required for recovery. See [PATCH-095.md](PATCH-095.md).


## PATCH-096 — lock inspection hardening (candidate)

- Reject symlink substitution for owner.json and verify the opened file and lock directory identities before parsing.
- Bound owner metadata to 16 KiB to avoid unbounded reads.
- Add filesystem tests for symlinked owner metadata and oversized records.
- Exact-head CI pending. No lock deletion, stale-owner inference or automatic recovery. See [PATCH-096.md](PATCH-096.md).


- **PATCH-102:** Extend the browser QA smoke suite with keyboard focus visibility and a 280px narrow-phone viewport. See [PATCH-102](PATCH-102.md).

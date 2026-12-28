## PATCH-098 — worker signal integration CI repair (2026-12-28)

- PATCH-097's exact-head Node job reached test 317; both spawned-process SIGINT/SIGTERM tests timed out at 8 seconds and the job was subsequently cancelled. The complete Node suite therefore did not pass.
- Replaced generated `node -e` source and stdout sentinel polling with a dedicated fixture process using IPC readiness and abort acknowledgements. The parent registers acknowledgements and close waits before sending the OS signal and retains a hard cleanup deadline.
- Removed the duplicate exact-16-KiB owner-record test found during source review; strengthened the oversized-record test to verify the file remains unchanged after read-only inspection.
- PATCH-097 Android passed; publish-preview was skipped by branch conditions. PATCH-098 exact-head CI pending. No local test, full worker, live Ollama or handset test is claimed.
- No Android permission or app-control changes; banking, wallet and payment apps remain excluded; no lock/accessibility bypass.

# Owner instructions — inserted patches

2026-12-03

Keep original V120 patch numbering, scope and order unchanged. New owner requests are separate inserted patches, identified by a suffix on the most recent original patch (for example 013-A, 013-B). Implement and verify these additions before resuming the next original patch (014 in this example). Do not renumber or replace the original 120, and track inserted patches separately from original progress.

## PATCH-068-G6 — integration QA

G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. Develop [49675952386](https://github.com/clawahmed-web/abshdy/actions/runs/49675952386) passed Node (257 passed, 2 skipped, 0 failed), both Android builds and unified APK publication. Real loopback TLS fixture test 158 passed. [Chromium 49675952389](https://github.com/clawahmed-web/abshdy/actions/runs/49675952389) and [OCR 49675952318](https://github.com/clawahmed-web/abshdy/actions/runs/49675952318) passed. [Unified release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ca827b261fec) includes a 397,259,947-byte APK. Physical handset, live Wikipedia and actual third-party assistant compatibility remain unverified; no automatic ChatGPT app integration.

## Inserted PATCH-068-G5 — task routing (candidate CI verified)

- G5 introduces a task router in chat and Tools. Local is always the default. Wikipedia, paired peer and manual ChatGPT handoff are offered only if enabled, compatible and the draft fits the chosen provider limits; recheck draft and capabilities at selection. Each external path still uses existing review and confirmation. Local fallback on lookup/peer failure or expired peer session requires explicit confirmation and restores only a draft, never silently sends or executes. Source attribution remains in Wikipedia and peer result dialogs. No automatic external routing, paid inference, or new OS permissions. Three JVM test groups cover provider availability, default route and bounded fallback. G5 candidate run 49663951834 passed Node and Android checks and was promoted to develop. G4 unified release run 49663564106 passed publication; one APK at preview-04a8943c9b6f. Physical device QA remains pending.

## Inserted PATCH-068-G4 — unified Android modes (candidate CI verified)

- G4 consolidates public Android distribution into one unified APK using original package com.abshdy.app and versionCode 121. Same local model, history and tools in both runtime modes. In-memory master direct-network switch defaults off on new activity creation; separate Wikipedia/peer opt-ins and confirmations remain required. Selecting Offline cancels active clients and drops peer credentials. External browser/app handoff remains separately controlled. Unified manifest declares INTERNET; offline mode is application-level, not an OS permission guarantee. CI still builds/tests strict no-INTERNET debug variant but publishes only unified APK, source ZIP, checksums. No automatic migration from old com.abshdy.app.connected; do not uninstall until data preservation is considered. Existing debug preview update depends on matching signing certificate. Three JVM policy test groups added. G4 candidate [49653232126](https://github.com/clawahmed-web/abshdy/actions/runs/49653232126) passed Node and Android build/unit/model/permission checks; browser [49653232231](https://github.com/clawahmed-web/abshdy/actions/runs/49653232231) passed. Promoted 04a8943 to develop; publication and handset runtime/migration QA pending.

## Inserted PATCH-068-G3 — app action permissions (candidate CI verified)

- G3 adds per-action opt-in permissions for SMS and email drafts, calendar event editor, and map search, available in both variants. Android's fixed official intents hand off only user-entered, validated and individually confirmed fields; final send/save/navigation remains in the receiving app. Existing app-launch/sharing settings are enforced at dispatch; peer bridge can now be disabled centrally and an active request cancelled. Local rolling handoff audit contains only timestamp/action/outcome (30 entries) and can be cleared; chooser launch is not evidence of task completion. No new Android permissions, accessibility automation, background control, remote tool execution, or actual messaging/calendar-write privileges. Three JVM policy test groups cover gates, bounds and metadata-only log. G2 develop release [49648711162](https://github.com/clawahmed-web/abshdy/actions/runs/49648711162) succeeded and dual APKs published. G3 candidate [49649125055](https://github.com/clawahmed-web/abshdy/actions/runs/49649125055) passed Node and both Android build/test/model/permission checks; promoted 081e33f to develop. Actual app handler/phone QA pending.

## Inserted PATCH-068-G2 — authenticated text peer bridge (candidate CI verified)

- G2 introduces explicit text-only peer protocol with HTTPS capability and task endpoints; temporary in-memory pairing with random 256-bit session token, 15-minute maximum, cancellation on background, explicit confirmation per task, fixed paths, TLS trust, no redirects, bounded payloads and replies, no tools/files/history sharing. Laptop reference adapter calls a configured loopback-only OpenAI-compatible local assistant /v1/chat/completions API, no API key or remote inference service. It requires user-managed trusted TLS cert/key and compatible local assistant endpoint. Node protocol tests use loopback fixture (not production HTTP); JVM policy tests cover origin, consent/expiry and bounds. No actual Mark LVIII or ChatGPT app integration, no physical peer/device test yet. G2 candidate [49638239134](https://github.com/clawahmed-web/abshdy/actions/runs/49638239134) passed Node, Android and dual-APK checks; [Chromium 49638239534](https://github.com/clawahmed-web/abshdy/actions/runs/49638239534) passed. Promoted d3d04dc to develop. Actual TLS peer/device integration is pending.

## Inserted PATCH-068-G1A — source reading (candidate CI verified)

- G1A adds a separate confirmed Wikipedia article introduction lookup after search selection using the MediaWiki TextExtracts plain-text API, bounded by page ID and 1000 characters. Results display source title/link and untrusted excerpt; optional explicit insertion replaces the local chat draft without sending or executing it. Offline variant unchanged; direct lookups remain opt-in. Tests cover endpoint/opt-in, sanitized excerpt and draft limit. No general web crawler, automatic ChatGPT integration, or peer pairing implemented yet. G1A candidate [49621817211](https://github.com/clawahmed-web/abshdy/actions/runs/49621817211) passed Node, both Android variants and isolation checks; promoted 8437d1c to develop. Real phone/provider QA pending.

## Inserted PATCH-068-G1 — optional direct lookup (candidate CI verified)

- G1 starts the approved optional connection scope with separate Android Connected debug-signed build (application ID com.abshdy.app.connected), INTERNET only in that variant, strict HTTPS and disabled legacy WebView. Default debug APK and local inference unchanged; direct lookup defaults off and each query requires separate review/confirmation. Fixed Arabic/English Wikipedia API host and path, encoded user query only, no redirects, normal certificate validation, bounded responses, timeouts and cancellation on leaving foreground; up to five plain titles with numeric source links. No chat history/files/credentials sent. No direct OpenAI API, hosted inference, arbitrary web retrieval, laptop pairing or automation yet. Four JVM test groups cover opt-in, endpoint, response bounds, source links; CI builds both packages and verifies permissions, IDs and embedded model. G1 candidate [49620663088](https://github.com/clawahmed-web/abshdy/actions/runs/49620663088) passed Node, Android tests/build for both APKs, embedded model integrity and separate permission/application-ID checks. Promoted verified candidate f2661de to develop; live provider and physical phone tests pending.

## Inserted PATCH-068-D6 — browser QA and UI fixes (candidate CI verified)

- D6 fixes initial session interaction gate, stale model selection and Send availability after server loss, tablet account access, narrow Home layout, and service-worker cache scope/fallback. Adds actual Chromium QA workflow with real loopback Abshdy server and deterministic mock Ollama, temporary account/data, desktop/tablet/phone screenshots, auth, Home preferences, navigation, fixture Send, model disconnect and logout checks. No actual inference, Android device or external integration tested by this workflow. D6 candidate browser [49595176690](https://github.com/clawahmed-web/abshdy/actions/runs/49595176690) passed real Chromium UI with loopback fixture, and [49595176750](https://github.com/clawahmed-web/abshdy/actions/runs/49595176750) passed Node, Android, bundled model integrity and no-INTERNET checks. Candidate release skipped by design. Physical Android inference and external integrations remain untested.

## Inserted PATCH-068-D5 — Web home workspace (candidate CI verified)

- D5 adds a bilingual desktop/mobile Home dashboard using existing same-origin status, actual authenticated project/current-list chat counts, selected model, ready/offline/no-model/thinking states; role-gated shortcuts preserve Chat, Library, Studio, Sandbox and Admin. Five procedural CSS avatars and three scoped Home palettes persist only UI preferences; reduced-motion respected. Mobile sidebar account controls remain reachable and chat viewport gets a minimum height. No new network routes or paid inference. Four Node test groups cover preference validation, actual status, navigation role gating and storage failures. D5 candidate [CI 49587678552](https://github.com/clawahmed-web/abshdy/actions/runs/49587678552) passed Node 254/256 (2 skipped, zero failures), backup, Android unit/build, embedded model and no-INTERNET checks. Publish skipped by design on candidate branch. Real browser and device QA pending.

## Inserted PATCH-068-D4 — settings and integrations (CI verified)

- D4 adds settings center with actual model-file/free-space/microphone status, Android app permission settings, persisted dictation language and opt-out switches for text handoff, external browser and launching apps. Adds explicit Google browser search, manual copy-and-open ChatGPT from current draft, ordinary number dialer (never calls automatically), and app-info handoff for selected installed apps. Three JVM policy test groups validate search encoding, phone number validation and settings gating. No direct Internet permission, no OpenAI API, no accessibility automation, no background collection or auto-send. D4 [CI 49586098448](https://github.com/clawahmed-web/abshdy/actions/runs/49586098448) initially failed Maven Central HTTP 429, then passed Node, Android, bundled model integrity, no-INTERNET and publication on retry. [OCR 49586098455](https://github.com/clawahmed-web/abshdy/actions/runs/49586098455) passed. [D4 APK](https://github.com/clawahmed-web/abshdy/releases/tag/preview-616f0b4c8788) 397,227,235 bytes. Physical QA pending. G connected transport and in-app controls remain separate.

## Inserted PATCH-068-D3C — same-phone handoff and app launcher (CI verified)

- Adds explicit same-phone plain-text handoff via Android Sharesheet (draft or last response, review and confirm), receiving ACTION_SEND text/plain up to 1500 characters into a reviewed editable draft, direct ChatGPT launch if installed or user-confirmed website fallback, HTTPS-only external browser handoff, and a user-selected installed-app launcher. No automatic send, login scraping, accessibility service, background surveillance, or reading third-party app data. No INTERNET permission or paid inference. Three JVM policy test groups cover payload limits and URI validation. Real ChatGPT share compatibility, external app launch, Send inference and device UI require physical testing. Direct network bridge, opt-in API and in-app control are future G work.

## Inserted PATCH-068-D3B — AI Hub roster (CI verified)

- Owner approved AI Hub for external assistants (including Jarvis/Mark-compatible adapters). D3B adds Home and Tools entries and an offline roster: add/remove up to 20 unique named assistant profiles, select intended Local API/MCP/custom/Bluetooth connector, store an optional nonsecret device note. All registrations explicitly disconnected; no pairing, transport, model inference delegation or external execution yet. Three JVM test groups cover input validation, duplicates and capacity. No new permissions; local-only bundled model remains default. Full bridge reserved for G, after UI D4–D6 and prior planned work.

## Inserted PATCH-068-D3A — bundled model (CI verified)

- Owner requests a usable bundled model instead of manually importing it. Android preview CI downloads pinned Apache-2.0 Qwen3-0.6B INT4 no-think LiteRT-LM (347,251,840 bytes), verifies size and SHA-256, includes attribution/license, and verifies the packaged bytes. No weights committed; no app INTERNET permission. On first launch the app streams the included model into private storage, checks hash and size, preserves existing models and explicit deletion, and reports progress. Setup remains actionable without a model; lean builds route to import. Two JVM test groups for verified copy and rejection of malformed/cancelled copies. CI [49581204987](https://github.com/clawahmed-web/abshdy/actions/runs/49581204987) passed Android unit tests, APK build, bundled-model checksum verification, absence of INTERNET permission, Node tests and publication. [OCR 49581204940](https://github.com/clawahmed-web/abshdy/actions/runs/49581204940) passed. [Release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e1c8b5a52c91) published a 397,194,315-byte APK. Actual first launch/inference and Send on a device remain unverified.

## Inserted PATCH-068-D3 — character movement and placement (CI verified)

- Adds locally persisted small/medium/large avatar size, left/right/center header placement, gentle/normal/lively motion speed, and optional touch reactions. The five vector characters now use state-dependent eye/brow/mouth poses, periodic blinking, bounded gaze tracking during touch, brief reaction highlights, and subtle movement; no actual emotion detection, audio phoneme lip-sync, 3D rig or system overlay. Layout caps size and falls back from center on short screens; system/user motion disablement is honored. Customization previews size, placement, speed and state before save. Four JVM policy test groups cover defaults, bounds, reduced motion and state poses. D3 CI [49579689248](https://github.com/clawahmed-web/abshdy/actions/runs/49579689248) passed Android, Node and publication; [OCR 49579689126](https://github.com/clawahmed-web/abshdy/actions/runs/49579689126) passed. Physical visual/touch validation remains pending. No additional permissions or memory work.

## Inserted PATCH-068-D2 — home dashboard and navigation (CI verified)

- Adds a native four-page shell (Home/Dashboard, Chat, Tools, Settings) with bottom navigation and Home back behavior. Dashboard shows actual operation state, local history count and model-file readiness without claiming inference was verified. Tools reuse existing camera/screenshot, dictation and explicit command flow; settings retain model import/delete, chat clearing and appearance. Chat draft survives page switches; voice stops when leaving chat. Keyboard and short-height layouts compact Chat; themes apply to all pages. Four JVM policy test groups cover navigation, readiness, vision gating and compact layout. No new permissions or memory features. D2 CI [49578539158](https://github.com/clawahmed-web/abshdy/actions/runs/49578539158) passed Node tests, backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49578539021](https://github.com/clawahmed-web/abshdy/actions/runs/49578539021) passed. [D2 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-84c5c78ea4db) published 49,937,365-byte APK. Physical navigation/layout remains unverified.

## Inserted PATCH-068-D1 — chat interface and customization studio (CI verified)

- Adds native chat bubbles with selectable bilingual text, a compact composer, direct vision/command shortcuts, keyboard-aware compact mode on Android 11+, three persisted themes and three font sizes. Adds cat and turtle vector avatars, live customization preview for all five runtime states, color/style/name/motion selection and reset-before-save. Preserves prior local-only inference, permissions and history. Four JVM policy test groups added; D1 CI [49577235654](https://github.com/clawahmed-web/abshdy/actions/runs/49577235654) passed Node 250/252 (2 skipped, 0 failures), backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49577235694](https://github.com/clawahmed-web/abshdy/actions/runs/49577235694) passed. [D1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd1915152fe6) published a 49,920,981-byte APK. Physical layout and customization behavior remain unverified.

## Inserted PATCH-068-D — Android interactive avatar (CI verified)

- Adds a compact native Android header and collapsible tool panel; original vector robot, orb and fox characters, four accents, editable display name and optional motion persisted locally. Listening uses recognizer callbacks, speaking uses TTS utterance callbacks (stale utterances ignored), thinking tracks text/image inference and working tracks other busy operations. Animation pauses offscreen and respects disabled system animations. Four JVM policy test groups cover state priority, profile defaults/limits, and stale speech events. No extra permissions or third-party assets. D CI [49575517088](https://github.com/clawahmed-web/abshdy/actions/runs/49575517088) failed initially due Maven Central HTTP 429; retry passed Android unit tests, APK build, no-INTERNET permission and publishing. Node 250/252 (2 skipped, 0 failures), backup and [OCR 49575516928](https://github.com/clawahmed-web/abshdy/actions/runs/49575516928) passed. [D preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-afd60d87aabf) published 49,920,981-byte APK. Physical layout and audio animation remain unverified.

## Inserted PATCH-068-C1 — capture (CI verified)

- Adds full-size camera capture via EXTRA_OUTPUT and a non-exported temporary-file provider, with bounded JPEG decoding and 8 MiB model input limit; adds one-shot MediaProjection after fresh system consent, foreground notification/cancel, 4-second delay, 12-second timeout, one in-memory result, and explicit review before local inference. No internet permission, root, accessibility, or continuous recording. Three new JVM test groups and eight-route regression. CI [49572453965](https://github.com/clawahmed-web/abshdy/actions/runs/49572453965) passed Node 250/252 (0 failures, 2 skipped), backup, Android JVM tests, APK build, no-INTERNET permission and publication. [OCR 49572453982](https://github.com/clawahmed-web/abshdy/actions/runs/49572453982) passed. [C1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-662447b93d02) published 49,904,597-byte APK. Physical camera/screen/model validation remains pending. OEM camera, orientation, selected-app capture and cancellation must be checked.

## Inserted PATCH-068-C — camera and static screenshot (CI verified)

- Adds six explicit source/task routes for file, system-camera thumbnail, and user-selected saved screenshot with OCR or description. Confirmation is required before local inference; camera preview is low resolution, screenshots are static, not live. The existing 8 MiB/dimension gates and compatible LiteRT-LM vision-model requirement remain. Unexpected/cancelled activity results are rejected. No images/results added to chat history. No new permission or Mark source copied. Four JVM test groups added. CI [49568308473](https://github.com/clawahmed-web/abshdy/actions/runs/49568308473) initially failed because Maven Central returned HTTP 429; retry passed Android JVM tests, APK build, no-INTERNET permission check and release publication. Node 250/252 (2 skipped, 0 failed), backup and [OCR 49568308527](https://github.com/clawahmed-web/abshdy/actions/runs/49568308527) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d732170376bf) published the APK. Device inference remains unverified.

## Inserted PATCH-068-B — local Android commands (CI verified)

- Adds explicit bilingual local commands for clock/date, battery, app-volume storage, Android settings (general/Wi-Fi/Bluetooth/display/sound) and media volume (0–100%, confirmation plus readback). Commands need no AI model; recognized speech remains an editable draft. Unsupported input, arbitrary intents/URLs, compound commands, and model-generated actions are rejected. Four JUnit test groups added. CI [49565337948](https://github.com/clawahmed-web/abshdy/actions/runs/49565337948) verified 250/252 Node tests (2 skipped, 0 failed), backup, Android JVM tests, APK build and absence of INTERNET permission. [OCR 49565337934](https://github.com/clawahmed-web/abshdy/actions/runs/49565337934) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8669636afb19) published the 49,887,957-byte APK. Physical command tests remain pending.

## Inserted PATCH-068-A — Android local voice foundation (CI verified)

- Inserted PATCH-068-A adds opt-in Android on-device dictation (Android 12+, installed recognition service/language), review-before-send, and explicit playback of the last reply using installed non-network TTS voices. No Internet permission or hosted provider is added. Four JVM test cases were added. PATCH-068-A CI verified: [49564455141](https://github.com/clawahmed-web/abshdy/actions/runs/49564455141) passed 250/252 Node tests (2 skipped, 0 failures), backup, Android JVM tests, APK build and no-INTERNET-permission check. [OCR 49564455130](https://github.com/clawahmed-web/abshdy/actions/runs/49564455130) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e21f8e8b135e) published the 49,871,525-byte APK; physical on-device speech and airplane-mode verification remain pending.

## Inserted PATCH-065-R — real Windows CPU reconstruction verified

- Fixed two Windows reconstruction blockers: skip initialization for unused background removal, and create TripoSR's per-image output directory before each reconstruction attempt.
- The [upstream chair image](https://github.com/VAST-AI-Research/TripoSR/blob/107cefdc244c39106fa830359024f6a2f1c78871/examples/chair.png) reconstructed from verified official model weights on Windows with Python 3.12.3 and PyTorch 2.15.0+cpu. The runner measured 94.255 seconds on four CPU threads. The editable mesh had 9,134 vertices and 18,268 colored triangles. Its normalized dimensions were 57.24 × 51.93 × 100.00 mm. Vertex editing and whole-part recoloring passed.
- The closed model exported as STL and 3MF. The printer planner split it on X and Z into three closed pieces for a sample 46.94 × 52.93 × 82.00 mm build volume. Trimesh independently confirmed all STL pieces were closed and fit. The split 3MF contained three build items, millimeter units, and 10,943 color entries.
- 25/25 focused local tests and JavaScript and PowerShell syntax checks passed. [CI 47651011704](https://github.com/clawahmed-web/abshdy/actions/runs/47651011704), [OCR 47651011683](https://github.com/clawahmed-web/abshdy/actions/runs/47651011683), and [Preview preview-bb0cbf64a7f2](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bb0cbf64a7f2) passed.
- This is one public test photo on the Windows verification host. Lenovo and phone performance, desktop slicer import, and physical printing remain to be verified.

## Inserted PATCH-065-Q — printer-fit split on multiple axes

- The print planner can preview cuts for a closed part that exceeds the entered build volume on more than one world axis. It checks each resulting part for closure and size before offering Apply. The preview shows cut positions and dimensions. One undo restores the original scene.
- 71/71 focused print, mesh, and UI tests passed. [CI 47649940531](https://github.com/clawahmed-web/abshdy/actions/runs/47649940531), [OCR 47649940410](https://github.com/clawahmed-web/abshdy/actions/runs/47649940410), and [Preview preview-453d3f7e3ad4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-453d3f7e3ad4) passed.
- The planner offers up to 12 pieces and can fall back to manual cuts for complex cross-sections. The Windows TripoSR sample, slicer review, and physical printing remain open.

## Inserted PATCH-065-P — keep reconstructed colors editable

- The editor imports normalized RGB from colored OBJ vertices, including TripoSR output, into editable per-face colors. The existing surface paint and print export retain those colors. An explicit whole-part color action is undoable.
- 62/62 focused mesh, OBJ, and UI tests and JavaScript syntax checks passed. [CI 47630215740](https://github.com/clawahmed-web/abshdy/actions/runs/47630215740), [OCR 47630215724](https://github.com/clawahmed-web/abshdy/actions/runs/47630215724), and [Preview preview-5b62752e3463](https://github.com/clawahmed-web/abshdy/releases/tag/preview-5b62752e3463) passed.
- The official TripoSR checkpoint is downloaded and matches its published SHA-256. The Windows dependency install is still running. The smoke run, slicer review, and physical print are pending.

## Inserted PATCH-065-O — offline TripoSR readiness and setup for Windows

- Windows setup caches the DINO encoder configuration for offline TripoSR. Reconstruction and readiness share the same cache. A new optional CPU surface extractor uses a prebuilt wheel, and the setup uses compatible Python packages.
- The Windows-focused suite passed 23/23, including the local readiness endpoint and a missing/present DINO configuration fixture. The setup parser, three path-guard cases, and relevant JavaScript and Python syntax checks passed. [CI 47629336216](https://github.com/clawahmed-web/abshdy/actions/runs/47629336216) passed on attempt 2 after Maven Central returned HTTP 429 to the APK build in attempt 1. [OCR 47629336293](https://github.com/clawahmed-web/abshdy/actions/runs/47629336293) passed.
- [Preview preview-3b562fa5ae58](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3b562fa5ae58) includes [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/SHA256SUMS.txt). The Windows verification environment is still downloading the checkpoint and dependencies. Device performance, the Android 3D experience, slicer compatibility, and printing remain unverified.

## Inserted PATCH-065-N — preview cuts to fit the printer

- The web editor previews cut planes and the dimensions of every resulting part if a closed mesh exceeds the printer's build volume on one world axis. It measures the actual capped meshes before enabling Apply. One undo restores the source part.
- Focused print, mesh, and UI checks passed 78/78. [CI 47627861377](https://github.com/clawahmed-web/abshdy/actions/runs/47627861377), [OCR 47627861397](https://github.com/clawahmed-web/abshdy/actions/runs/47627861397), and [Preview preview-58f5f9ad996e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-58f5f9ad996e) passed.
- Automatic planning supports one oversized axis and up to 12 pieces. Complex sections may still require manual cuts. A slicer and a physical print remain unverified. Next: PATCH-065-O for local reconstruction verification.

## Inserted PATCH-065-M — optional local CPU PyTorch setup for TripoSR

- Added a Windows `-InstallCpuPyTorch` option that installs official CPU-only PyTorch/TorchVision into the isolated TripoSR environment only when PyTorch cannot be imported, then verifies the import. It leaves working PyTorch installs in place and preserves the current GPU setup flow.
- Added Arabic/English UI guidance and the CPU setup command. Source/weight downloads remain confirmation-gated and outside the repository.
- Focused UI tests passed 13/13; PowerShell parsing passed. CI [47626188005](https://github.com/clawahmed-web/abshdy/actions/runs/47626188005), OCR [47626188040](https://github.com/clawahmed-web/abshdy/actions/runs/47626188040), and Preview [preview-71975225a6b4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-71975225a6b4) passed. The Preview contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/SHA256SUMS.txt).
- No TripoSR setup, weights, inference, device test, slicer import, or physical print was run. PATCH-065-N is next; original PATCH numbering and `main` remain unchanged.

## Inserted PATCH-065-L — place the selected part on the printer bed

- Added centered or corner printer-bed origins. Placement requires a closed part that fits the entered bed size in its current orientation and moves only the selected part; geometry/material stay unchanged and undo/redo is recorded.
- Focused mesh/print/UI tests passed 63/63 locally. Full Node CI [47624946696](https://github.com/clawahmed-web/abshdy/actions/runs/47624946696), OCR [47624946690](https://github.com/clawahmed-web/abshdy/actions/runs/47624946690), and preview [preview-6fa019f63b9a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-6fa019f63b9a) passed. The preview contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/SHA256SUMS.txt).
- No slicer import, physical print, TripoSR inference, or target-device run was performed.
- PATCH-065-M will provide a local CPU PyTorch setup path for Windows systems without CUDA. Original PATCH numbering and main remain unchanged.

## Inserted PATCH-065-K — apply printer orientation in the 3D editor

- Added a selector and action to apply one fitting 90-degree axis permutation to the selected part. The world-space center, scale, mesh, and colors are preserved; undo/redo and project save retain the orientation.
- Focused mesh/editor/print tests passed 61/61 locally and syntax checks passed. Full Node CI [47624163783](https://github.com/clawahmed-web/abshdy/actions/runs/47624163783), OCR [47624163778](https://github.com/clawahmed-web/abshdy/actions/runs/47624163778), and preview [preview-9301045b32e8](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9301045b32e8) passed. The preview contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/SHA256SUMS.txt).
- No slicer review, physical print, TripoSR inference, or target-device run was performed.
- Next, PATCH-065-L will place a selected part on the bed with an explicitly chosen centered or corner origin; original PATCH numbering and main stay unchanged.

## Inserted PATCH-065-J — 90-degree printer orientation suggestions

- Added all six X/Y/Z axis permutations to the printer-bed fit helper. The UI lists fitting alternatives and their resulting dimensions when the current orientation does not fit.
- This is an advisory dimensions-only check; it does not rotate the mesh, evaluate angled rotations, supports, slicer margins, or material settings.
- Focused print/UI tests passed 8/8 and syntax checks passed. The broader local 3D suite had 106 passes; its single loopback API test hit Windows EACCES. Full Node CI [47623269710](https://github.com/clawahmed-web/abshdy/actions/runs/47623269710), OCR [47623269711](https://github.com/clawahmed-web/abshdy/actions/runs/47623269711), and preview [preview-9cd5a23ba349](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9cd5a23ba349) passed.
- The preview provides the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/SHA256SUMS.txt). No TripoSR inference, slicer import, physical print, or device run was performed.
- PATCH-065-K will apply a chosen orientation in the editor with undo support, without changing the original 120-patch numbering.

## Inserted PATCH-065-I — custom printer bed fit check (CI and preview passed)

- Added optional X/Y/Z printer-bed dimensions in millimeters and a selected-part fit result that identifies oversized axes in the current orientation. The check is advisory and leaves the mesh unchanged.
- Focused printer-fit/UI tests passed 6/6 locally. GitHub CI [47622219478](https://github.com/clawahmed-web/abshdy/actions/runs/47622219478) passed Node tests, Android build, and Preview publishing; OCR [47622219467](https://github.com/clawahmed-web/abshdy/actions/runs/47622219467) passed.
- Preview [preview-7f6f93012128](https://github.com/clawahmed-web/abshdy/releases/tag/preview-7f6f93012128) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-7f6f93012128/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-7f6f93012128/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-7f6f93012128/SHA256SUMS.txt).
- No slicer import, physical print, TripoSR model inference, or HONOR/Lenovo device run was performed. Original PATCH-001–PATCH-120 numbering and main are unchanged.

## Inserted PATCH-065-F — generated mesh print-readiness result (CI and preview passed)

- After local TripoSR reconstruction, the app now checks only the newly generated mesh after applying its object transform. It no longer bases the generated model's status on unrelated parts in the current scene.
- A closed, consistently wound generated part receives the ready status. An editable but open part gets a clear Arabic/English warning that STL export remains blocked and points to the simple planar-hole repair or further shape editing. No geometry is changed automatically.
- Focused mesh/editor/print/project/viewer/TripoSR UI checks passed 73/73; JavaScript syntax checks passed. GitHub CI [47618005257](https://github.com/clawahmed-web/abshdy/actions/runs/47618005257) passed Node tests, V1 backup/package verification, Android APK build, and the offline-permission check; OCR [47618005279](https://github.com/clawahmed-web/abshdy/actions/runs/47618005279) passed.
- Preview [preview-e5199c53e6e6](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e5199c53e6e6) contains the APK, full source ZIP, and SHA-256 sums.
- Limits: this checks the generated geometry after a successful inference; it does not claim that TripoSR is installed or that inference was run on the Lenovo/HONOR device. Browser/device review, slicer import, and physical printing remain unverified. Main remains unchanged; continue 3D work before OCR/chat.

## Inserted PATCH-065-E — safe planar hole repair (CI and preview passed)

- Surface deletion now keeps face colors aligned with the remaining triangles. A new local repair action traces mesh boundary loops, rejects branching, non-manifold, self-crossing, nested, overlapping, or non-planar openings, and triangulates simple flat openings with cap faces oriented against the boundary.
- Every candidate is checked as a closed mesh before it can replace the scene. New cap faces use the part's base color; the action is one undoable edit. The UI enables it only for an invalid selected part and clearly says curved openings are not handled automatically.
- Focused mesh/editor/print/project/viewer/TripoSR UI tests passed 72/72; JavaScript syntax checks passed. GitHub CI [47617250349](https://github.com/clawahmed-web/abshdy/actions/runs/47617250349) passed Node tests, V1 backup/package verification, Android APK build, and the offline-permission check. OCR [47617250391](https://github.com/clawahmed-web/abshdy/actions/runs/47617250391) passed.
- Preview [preview-ae6bc907e0de](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ae6bc907e0de) contains the Android APK, full source ZIP, and SHA-256 sums.
- Limits: curved/non-planar, complex, and nested openings are rejected safely. No browser/device review, real TripoSR inference, slicer import, or physical print was performed. Main remains unchanged; continue 3D work before OCR/chat.

## Inserted PATCH-065-D — local Boolean solid editing (CI and preview passed)

- Added union, subtraction, and intersection for two selected closed mesh parts. Each operation evaluates their world-space transforms, returns actual editable geometry, removes the tool part only after the result validates, preserves the source surface colors, and records one undo step.
- Added Arabic/English target and tool selectors, operation choices, clear limits for closed inputs up to 10,000 triangles per part, and localized guidance for unsupported or empty results.
- The BSP splitter samples balanced planes for denser meshes and checks output topology before changing the scene. Each result must be a closed, consistently wound mesh; disjoint intersection and invalid input are rejected without changing either part.
- Focused mesh/editor/print/project/viewer/TripoSR UI checks passed 70/70; JavaScript syntax checks passed. The full local run reported 159/212 tests passing; 53 failed in this Windows session, including loopback API tests denied with EACCES and a dependent vision-benchmark assertion. The local `npm` command is unavailable; the equivalent `node --test test/*.test.mjs` was run.
- GitHub Actions [47615808134](https://github.com/clawahmed-web/abshdy/actions/runs/47615808134) passed Node.js tests, V1 backup/source packaging, Android APK build, offline-permission checks, and Preview release. OCR workflow [47615808113](https://github.com/clawahmed-web/abshdy/actions/runs/47615808113) passed. Preview [preview-4f28a569c030](https://github.com/clawahmed-web/abshdy/releases/tag/preview-4f28a569c030) contains the Android APK, full source ZIP, and SHA-256 sums.
- Limits: each input must be a valid closed mesh with no more than 10,000 triangles. This is not a claim of slicer import, physical printing, browser/device use, or real TripoSR inference.
- This inserted patch keeps the original 120-item numbering unchanged. Next is further 3D work before OCR and chat.


## Current continuation priority (guidance only; no new patch number)

- The owner prioritizes a real local image-to-full-3D result whose complete geometry can be edited, extended, cut, colored, split into print pieces, and exported. A 2.5D photo relief remains an optional flat-backed effect, never a full 3D reconstruction.
- Continue 3D and print work before chat improvements. Keep model files local and do not claim real inference, slicer compatibility, or a physical print without evidence.

A private test page is now deployed: [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site). It requires the owner's ChatGPT sign-in; deployment is confirmed, while live interaction review awaits sign-in. It is only a browser-local 2.5D relief/STL prototype, not the full app or full AI reconstruction. The CI debug APK is in [artifact 15913088504](https://github.com/clawahmed-web/abshdy/actions/runs/47474321665/artifacts/15913088504), a ZIP that expires 2026-12-12; the APK is a separate local-chat preview and does not include this 3D page. Continue to label server/model requirements accurately. No public exposure of a private server or repository; no paid infrastructure without approval.

Inserted scope: 013-A Android testable preview (build, install, connection validation); 013-B handwritten OCR data acquisition/training and held-out 5,000-image test, as specified in HANDWRITING_OCR_PLAN.md (split into further suffixes if needed). The original Patch 014 remains unchanged and follows the inserted work. Neither inserted scope is complete until its corresponding real checks pass.

## 013-A — owner phone test follow-up

- Initial debug APK successfully built and installed/launched on the owner's physical Android device. Owner screenshot shows status-bar overlap (Connect inaccessible) and emulator-only 10.0.2.2 endpoint failure. Live AI use is not verified.
- Reworked Android connection layout with safe window insets, stacked full-width 52dp controls, keyboard Go handling, visible connection errors, and no emulator default on real phones. HTTPS is required on physical devices; no SSL bypass. Navigation restricted to selected scheme/host/port. Build and device retest pending.
- Bluetooth connection is not implemented in the present wrapper. Any future Bluetooth connection control must use the same safe layout; transport design and permission handling remain separate unverified work.
- The HTTPS server requirement applied to the earlier WebView preview. After the local-only decision, the replacement native app does not need a remote server, but it still needs a compatible model and actual phone testing. Do not mark 013-A complete until mobile use is verified. Original Patch 014 remains after inserted work.

## Final add-on — PATCH-120-A (after original 120)

Owner instruction: leave all 120 original patches in their existing order. Put the expanded language and speech scope at the very end, as a separate PATCH-120-A; do not count it as one of the original 120. Keep the earlier 013-B handwriting/prescription baseline and 5,000-image requirement, but reserve expanded dialect-aware OCR and speech work for 120-A.

- OCR: recognize printed and handwritten Arabic (including Egyptian colloquial Arabic and connected/cursive handwriting), English cursive, Arabic diacritics including shadda, and difficult legible handwriting. Retain literal transcription alongside optional interpreted/normalized text; flag uncertainty rather than guessing. Preserve Arabic/English mixed text and numbers. Prescription transcription must require human verification.
- Speech-to-text: Egyptian Arabic, Modern Standard Arabic, English and representative regional Arabic dialects (Levantine, Gulf, Iraqi, Maghrebi, Sudanese); evaluate separately including code-switching, noisy recordings and different speakers. Distinguish recognition from understanding/translation. No claimed coverage before testing.
- Add accessible Android/web recording and file upload, permissions, review/edit before sending, explicit retention/delete controls; use local models only. Use consented/licensed audio, speaker-disjoint test sets, and report WER/CER per dialect. No external inference providers or API keys.
- This final add-on is not implemented or verified yet.

## Owner decision — local-only architecture (supersedes cloud proposal)

- 013-C: verified Nuqta 0.8B via actual local Ollama and authenticated OCR API. Five identical SAQR Arabic handwriting lines: Tesseract CER 69.46%, Nuqta CER 6.38%, Nuqta WER 29.63%, exact match 1/5. Node 28/28 and APK build passed. Evidence: runs 47146374874 and 47146374666. Limited sample; not the 5,000-image evaluation.
- 013-D cloud experiment is shelved and must not be merged from chatgpt/patch-013-d-cloud. Its Node checks failed; no live provider request was verified. No OpenRouter/Gemini, hosted AI, API keys, or hosted storage in the default local-only version. Preserve that branch for history, do not delete it.
- Replace proposed 013-D/013-E cloud work with a local device runtime and persistence workstream. Android must run its own model inference and local data storage without a PC or an always-on remote server. Website may continue as a localhost app on a device running the backend; do not promise a standalone browser engine unless implemented and tested. Initial optional model downloads do not constitute cloud inference. No auto-upload of images or private records.
- Preserve earlier original 120 patches and the final 120-A scope. Do not count this scope decision as a completed implementation. Earlier Android preview code was a server-dependent WebView wrapper; the current preview is a native local app, but compatible-model inference and offline device testing remain open.

## Verification update — 2026-12-04

- **013-B — handwriting benchmark:** local benchmark/scoring plus writer- and document-disjoint split checks are implemented; the document-guard regression passed in [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557) (Node suite 28/28). GitHub Actions used the public CC-BY SAQR test split for a 100-line Arabic handwritten pilot and an exploratory comparison on 25 identical lines. The specialized TrOCR candidate performed worse than Tesseract and was not adopted. This is not training and does not satisfy the 5,000-image held-out target; English cursive and consented/de-identified prescription cohorts remain unverified. See [pilot run](https://github.com/clawahmed-web/abshdy/actions/runs/47140855480) and `HANDWRITING_OCR_PLAN.md`.
- **013-C — local Nuqta OCR:** actual local Ollama run on five SAQR handwriting lines: Tesseract CER 69.46%, Nuqta CER 6.38%, Nuqta WER 29.63%, exact match 1/5. This limited pilot is not the 5,000-image benchmark. Evidence: [run 47146374874](https://github.com/clawahmed-web/abshdy/actions/runs/47146374874).
- **013-D/E — native Android local chat and context:** LiteRT-LM local text inference, private transcript, bounded recent context (four recent pairs / 3,000 characters), and regression tests were merged. Android build/test evidence is in [run 47156660566](https://github.com/clawahmed-web/abshdy/actions/runs/47156660566). Real model inference on the owner's phone remains unverified; no model is bundled.
- **013-F — local image tasks:** added local image selection for OCR or image description, JPEG/PNG/WebP type checks, 8 MiB and dimension limits, and human-review messaging. [Run 47162199802](https://github.com/clawahmed-web/abshdy/actions/runs/47162199802) passed 28/28 Node tests, backup verification, Android unit tests/build, and the no-Internet-permission check. Its [debug APK artifact](https://github.com/clawahmed-web/abshdy/actions/runs/47162199802) does not bundle a compatible multimodal model. Real on-device vision/OCR is not verified.
- The 013-F code fast-forward landed at `ec7e5ce0354bba64cc4c8bd04dce9f8dcf82de88`; `main` was not changed. The separate `codex/resume-probe` PR was inspected and left open without merging.
- Original Patch 014's scope remains unchanged; its implementation is recorded in `patches/PATCH-014.md`. The inserted 013-A physical-device checks and 013-B 5,000-image evaluation are still open; suffix patches do not increment the original 120 count.

## Original Patch 014 update — 2026-12-04

Original Patch 014 is now implemented: `/api/conversations/:id/messages`, its `/stream` route, and `/api/ocr` share the same MIME, Base64, byte-size, and file-signature checks. Local integration tests reject malformed inputs before inference, OCR, or persistence; [GitHub Actions run 47343486869](https://github.com/clawahmed-web/abshdy/actions/runs/47343486869) passed the Node, backup, and Android build/permission checks. This does not complete either inserted 013-A or 013-B.

## 013-B data-source review — 2026-12-04

- KHATT is a possible modern Arabic source, but it uses the LDC non-member agreement and the catalog hides the applicable fee until login; it was not acquired under the no-paid-services constraint.
- IAM provides English handwriting and a writer-independent 1,861-line test set, but requires registration and is restricted to non-commercial research. It is a possible English-only evaluation source if the owner obtains access and confirms the terms fit the intended use.
- Muharaf provides 24,495 Arabic manuscript lines under CC BY-NC-SA 4.0; it is historical writing and cannot stand in for modern or prescription handwriting.
- BHCP-DOC has 893 English/Urdu prescription documents, requires an author contact for access, limits use to academic/non-commercial research, and prohibits redistribution without permission. It misses the Arabic requirement and 1,500-document target. No email was sent.
- No source was downloaded. The full target still needs licensed modern Arabic, English, and consented/de-identified prescription cohorts, writer/document-disjoint splits, and local evaluation. See `HANDWRITING_OCR_PLAN.md`.

Historical status note dated 2026-12-04: at that checkpoint PATCH-015 had not started, while inserted 013-A and 013-B were still open. Later work implemented original PATCH-015 through PATCH-021 and inserted PATCH-022-A; do not use that older sentence as the current release state. PATCH-013-A device verification and PATCH-013-B's 5,000-image benchmark remain open.

## 013-B follow-up source review — 2026-12-04

- AHAWP is a free-to-access controlled Arabic alphabet/word/paragraph corpus (Mendeley lists 53,199 letters, 8,144 words, 241 paragraphs from 82 writers; CC BY-NC 3.0). Its 241 paragraph images contain only three fixed texts, so they do not replace a broad Arabic handwriting test cohort.
- The Arabic Documents OCR Dataset advertises 10,000 CC0 pages, but access requires a form and full Arabic text is provided only for titles; line annotations are boxes without transcription.
- RxHandBD supplies 5,578 English prescription-word crops and a 1,115-image test split under MIT on Zenodo v1. It is not a full-page prescription benchmark and the published record does not establish writer/document independence.
- Mendeley lists 1,000 anonymized Bangla-English prescription pages under CC BY 4.0 and another 200 de-identified Bangla-English pages with medicine-region boxes. They are supplementary only: Bangla is not Arabic, and the 200-page set does not include full text transcriptions.
- No files were downloaded. These sources add possible supplementary evaluation data but do not close 013-B's Arabic/English/clinical prescription requirement or the held-out 5,000-image target.



## 013-A device-targeted model guide — 2026-12-04

- Owner device is HONOR 400 Pro (owner reports the OS is updated). Added an optional source guide for Qwen3 0.6B INT4 LiteRT-LM; this is a text-only candidate, not a verified phone build. The app disables its image/OCR action for that exact imported file.
- Model weights remain outside Git and are not bundled. The APK has no Internet permission; downloading the optional model is an explicit browser action. After import, local chat is designed to run without a PC/server.
- Official device/model sources and caveats are recorded in patches/PATCH-013-A.md. CI [run 47354090986](https://github.com/clawahmed-web/abshdy/actions/runs/47354090986) passed Node tests, backup restore, Android unit tests/build, and no-Internet-permission verification. Debug APK artifact [15852205825](https://github.com/clawahmed-web/abshdy/actions/runs/47354090986/artifacts/15852205825) expires 2026-12-11. Physical-phone tests remain open; do not mark 013-A complete yet.

## 022-A — owner-priority photo-to-2.5D relief preview — 2026-12-05

- Added the static preview at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site). Site deployment status is succeeded and access is owner-only; browser interaction remains pending owner sign-in.
- The browser accepts JPEG/PNG/WebP up to 20 MiB and 12 MP, samples image brightness into a closed relief mesh, and exposes physical width/height, base/relief height, contrast, and invert controls. It exports binary STL in millimeters. Inserted PATCH-022-C replaced edge-only wireframe with filled shaded faces. Uploaded image pixels are processed locally in the browser; no model inference or hosted file storage is used.
- This is a 2.5D relief, not complete 360-degree photo-to-object AI, advanced sculpting, or printer-ready verification. No slicer, physical print, phone model inference, or full-app website test has run.
- Four focused photo-relief tests passed. Code CI [run 47474321665](https://github.com/clawahmed-web/abshdy/actions/runs/47474321665) and develop CI [run 47477961739](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739) passed the 43/43 Node suite, syntax checks, backup restore, Android unit tests/build, and the no-Internet-permission check. The latest Android artifact [15914526988](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739/artifacts/15914526988) expires 2026-12-12 and contains the separate local-chat APK, not the 3D web page.
- The original 120-item list remains unchanged; this inserted preview does not complete the next original patch or any full image-to-3D requirement.

## 022-B — local TripoSR reconstruction adapter

- Added an authenticated local endpoint with a 20 MiB 3D image cap (chat/OCR remain 8 MiB) and a filled depth-tested renderer; it does not draw the object as tangled wireframe.
- Low-memory settings use chunk size 256 and marching-cubes resolution 128; CUDA out-of-memory retries on CPU. Full CI [run 47488134670](https://github.com/clawahmed-web/abshdy/actions/runs/47488134670) passed 49/49 Node tests including the 20 MiB boundary, backup restore, Android build/tests and permission verification.
- OBJ parser normalizes the longest side to 100 mm, supports scaling/rotation, and allows STL only after the closed/outward check. Slicer and physical-print checks remain open.
- No real TripoSR model, Lenovo inference, HONOR 400 Pro inference, slicer or printer has been tested. Live browser review remains open; 20 MiB applies only to the local 3D route.
- This inserted patch does not change the order or completion status of the original 120 items.

## 022-C — solid relief preview and 20 MiB upload repair — 2026-12-05

- Replaced edge-only rendering with filled, shaded triangle surfaces and raised the private browser preview limit to 20 MiB. The chat/OCR routes remain at 8 MiB and the 12 MP bound is unchanged.
- Site source commit a80fcfdf49161380c702aff4737bcbce638a58bb; deployment succeeded at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site), with owner-only access retained.
- node --check and git diff --check passed; mocked smoke check accepted 20 MiB, rejected +1 byte before image decode, and recorded 12,540 filled faces.
- Owner visual interaction, a real photo, slicer, physical print, and the full TripoSR route are not covered by this static page.
- Resume with original PATCH-022; the inserted repair does not count toward the original 120.

## Inserted PATCH-025-A — editable 3D scene workflow (2026-12-05)

- Added part-level scene editing to the main web studio: add box/sphere/cylinder, rename, duplicate, delete, edit per-axis position/rotation/non-uniform scale, import OBJ as another part, and export all scene parts as OBJ or validated STL.
- Local TripoSR results are appended as an editable scene object; clearing the photo source does not erase the scene. The separate brightness relief is still labeled 2.5D.
- Local verification passed 56/56 Node tests, syntax checks, backup restore (6 files / 11,774 bytes), and whitespace checks. GitHub Actions [run 47499809214](https://github.com/clawahmed-web/abshdy/actions/runs/47499809214) also passed Node, backup, Android build/unit, and permission checks. Browser smoke testing remains open.
- This does not include vertex/face sculpting, splitting an AI mesh into sub-parts, boolean modeling, direct mouse gizmos, Android 3D editing, or a configured TripoSR model. Browser smoke testing remains open as work continues on original PATCH-026.

## Inserted PATCH-025-B — direct mesh point editing (2026-12-05)

- Added a web editor mode to select a vertex on the chosen mesh, drag it to reshape the geometry, or edit its XYZ coordinates. OBJ export includes the changed points. Existing controls still add, move, duplicate, and remove separate parts.
- Eight focused mesh-editor tests and the full 60/60 Node suite passed locally. GitHub Actions [run 47503370615](https://github.com/clawahmed-web/abshdy/actions/runs/47503370615) passed the Node suite, backup verification, Android build/unit, and APK permission checks. Browser interaction remains pending.
- This does not provide face deletion, sculpt brushes, splitting one generated mesh into semantic parts, boolean tools, undo/redo, or depth-aware picking for dense meshes. TripoSR runtime, phone/Android editor, slicer, and physical print remain unverified.
- Original PATCH-026 multi-user account implementation is continuing; this inserted item does not change the original patch sequence.

## Inserted PATCH-025-C — whole-surface mesh editing (2026-12-05)

- Added mesh refinement, visible-face picking, local raise/lower/smooth brushes, surface triangle removal, an adjustable brush cursor, and scene undo/redo. Existing add/remove/position part controls and direct vertex edits remain.
- The focused mesh suite passed 12/12 and the full Node suite passed 65/65 after permitting temporary loopback test servers. GitHub Actions [run 47508930980](https://github.com/clawahmed-web/abshdy/actions/runs/47508930980) passed Node, backup, Android build/unit, and APK permission checks. Browser interaction stopped at owner setup before credentials were entered.
- Deleting a triangle leaves a hole and shows a warning. Boolean modeling, automatic repair, mesh segmentation, saved project history, Android 3D editing, and real TripoSR inference remain open. The original patch order is unchanged.

## Inserted PATCH-027-A — select and remove a mesh surface area (2026-12-05)

- Added drag selection for visible surface triangles with an orange overlay, selection count, clear action, and one-step deletion of the selected region. Existing part add/remove/place controls and sculpt brushes remain.
- Focused mesh tests passed 14/14; full Node suite passed 67/67, syntax checks and whitespace checks passed, and the backup restore drill verified 6 files / 11,774 bytes.
- Browser smoke test added a box, selected two triangles, confirmed the orange selection overlay appeared, deleted the selected region, then used undo to restore it. This exposed and fixed SVG visibility handling: the SVG `hidden` attribute is now toggled explicitly and its position follows the canvas.
- GitHub Actions [run 47515819448](https://github.com/clawahmed-web/abshdy/actions/runs/47515819448) passed Node tests, backup restore, Android build/unit checks, and APK permission verification.
- Deleting selected triangles leaves an opening, so STL export remains disabled until mesh repair. Boolean operations, hole repair, semantic segmentation, saved project history, Android 3D tools, and real TripoSR inference remain open.
- This inserted request does not change the original 120-patch numbering or order. Original PATCH-028 remains next.

## Inserted PATCH-029-A — editable surface-region extrusion (2026-12-05)

- Added a real mesh extrusion operation: select a face region, choose a height in world millimeters, and raise its cap while adding boundary walls. It changes the selected geometry instead of scaling the object.
- Part add/remove/duplicate/placement, vertex editing, subdivision and sculpt brushes, selected-region deletion, and undo/redo remain available in the web studio.
- Focused mesh tests passed 17/17; the full Node suite passed 72/72; JavaScript syntax, whitespace, and V1 restore checks passed. The restore drill verified 6 files / 11,774 bytes. A disposable local browser smoke test extruded two box triangles by 5 mm and the app reported the solid remained closed. GitHub Actions [run 47520070577](https://github.com/clawahmed-web/abshdy/actions/runs/47520070577) passed Node, backup, Android, and APK permission checks.
- General boolean union/cut, automatic hole repair, semantic splitting, Android mesh editing, real AI inference, slicer validation, and printing remain open. This insert leaves original PATCH-030 as the next item and does not change the 120-patch sequence.

## Inserted PATCH-042-A — raise chat/OCR image limit to 20 MiB (2026-12-05)

- In response to the owner's report that the 8 MiB limit blocked larger photos, raised chat, streaming chat, and OCR to 20 MiB to match 3D reconstruction. Library files remain 8 MiB.
- The full suite verifies exact 20 MiB acceptance and +1 rejection before inference, OCR, or persistence; 116/116 tests passed locally.
- This owner-requested suffix is inserted after original PATCH-042; original PATCH-043 follows.

## Inserted PATCH-054-A — fix permanent preview asset packaging (2026-12-06)

- Fixes the `develop` preview release job to merge its Actions artifacts and rename `app-debug.apk` to the permanent APK asset name. Adds a regression assertion for both paths.
- Original PATCH-054 run 47574526994 passed Node, backup, and Android checks, but its release step could not find the APK after artifact extraction. Corrected run [47575057102](https://github.com/clawahmed-web/abshdy/actions/runs/47575057102) passed and published the APK, full project source ZIP, and checksums in the latest permanent Release.
- Local Node suite passed 141/141 after the fix. This insertion does not change original PATCH-055 or the original 120-patch sequence.

## Inserted PATCH-054-B — temporary passwordless owner setup (2026-12-06)

- The initial owner may be created without entering a password. The API remains loopback-only and single-use. It hashes a server-generated random credential; no passwordless login is enabled.
- The interface shows a one-time recovery code after setup. Use it to set a password if signing in again later; empty-password sign-in remains rejected.
- Full Node suite passed 142/142, focused setup/recovery integration passed 1/1, and JavaScript syntax plus CRLF-aware whitespace checks passed. GitHub Actions [run 47576978216](https://github.com/clawahmed-web/abshdy/actions/runs/47576978216) passed Node, backup, Android tests/build, offline-permission check, and release publishing; OCR run [47576978191](https://github.com/clawahmed-web/abshdy/actions/runs/47576978191) passed.
- Release [preview-028db002f065](https://github.com/clawahmed-web/abshdy/releases/tag/preview-028db002f065) contains the complete source ZIP, Android preview APK, and checksums.
- This suffix is added after original PATCH-054 and inserted PATCH-054-A; original PATCH-055 follows.

## Inserted PATCH-055-A — passwordless owner setup form (2026-12-06)

- Removes the browser-native password requirement from first-owner setup. The setup UI hides the field and sends no password; existing-account sign-in applies the 12-character requirement.
- Preserves the server's loopback-only, single-use owner setup, random hashed credential, and one-time recovery code. Existing API clients may still supply a valid password; an explicitly supplied short password remains rejected.
- Focused UI/owner tests passed 3/3; full Node suite passed 143/143; syntax and CRLF-aware whitespace checks passed. GitHub Actions [run 47581574298](https://github.com/clawahmed-web/abshdy/actions/runs/47581574298) and OCR [run 47581574286](https://github.com/clawahmed-web/abshdy/actions/runs/47581574286) passed. Release [preview-ff49c08853b5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ff49c08853b5) contains the full source, APK, and checksums.
- This owner request follows original PATCH-055. Original PATCH-056 is recorded in [PATCH-056.md](PATCH-056.md); it keeps the original patch numbering intact.

## Inserted PATCH-056-A — local 3D readiness and photo flow (2026-12-06)

- Adds `GET /api/mesh/status` to report only TripoSR readiness and missing setting/file names, never configured paths.
- Photo upload checks readiness and starts full local TripoSR reconstruction automatically when the required source/model files are present. If setup is incomplete, the UI reports missing requirements and shows a local installation guide. The brightness relief remains an explicitly selected 2.5D option.
- Expands the 3D viewport, sizes the canvas from its actual rendered height, distinguishes Ollama offline from Ollama with no models, and blocks chat sending until a local model is selected.
- Node syntax checks passed; readiness helper tests passed 2/2 and UI tests passed 5/5. The local API integration test could not connect because loopback access returned `EACCES`; it passed in GitHub CI. Preview run 47590527271 and OCR run 47590527287 passed, and release preview-8eb37e5bb731 contains the APK, source ZIP, and checksums.
- No TripoSR source/model is configured in this environment. Real inference, browser/device interaction, and slicer or print validation remain unverified. Original PATCH-057 follows; the original 120-item numbering is unchanged.

## Inserted PATCH-057-A — plane splitting for printable parts (2026-12-06)

- Added a local X/Y/Z plane cut that replaces one selected closed mesh with two capped, independently editable parts. Each cut contour is triangulated and the outputs must pass closed-mesh validation before they enter the scene.
- The optional separation gap is applied in world millimeters after accounting for part scale and rotation. Each selected part can be exported as a separate binary STL after a second closed-mesh check.
- Added axis-range display, a safe default cut position, explicit errors for unsupported contours/faces, and large-mesh bounds that do not expand every coordinate into a function argument.
- Focused geometry and UI checks passed 38/38; syntax checks passed for the app, mesh editor, and both changed test files. Full GitHub CI [47594019993](https://github.com/clawahmed-web/abshdy/actions/runs/47594019993) passed with 165/167 Node tests passing and 2 skipped; Android build and offline-permission checks passed. OCR CI [47594019932](https://github.com/clawahmed-web/abshdy/actions/runs/47594019932) passed. Release [preview-e9370ee93fda](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e9370ee93fda) has the APK, source ZIP, and checksums. A first upload omitted the panel markup and CSS; CI caught it and a follow-up commit included both files before the passing run.
- Current limits: only simple closed cross-sections are supported. Hollow/nested contours, overlapping contours, cuts through existing vertices, non-planar or concave polygon faces, and overly complex cut boundaries are rejected. This does not provide arbitrary Boolean add/subtract or semantic AI part segmentation. TripoSR inference, browser/touch use, slicer import, and physical print remain unverified.
- Inserted PATCH-057-B adds per-part flat colors and paired OBJ/MTL export before original PATCH-058 resumes; arbitrary Boolean editing remains a 3D priority. No original numbering was changed.

### Owner acceptance criteria for remaining 3D work

- A reconstructed mesh must remain editable as geometry. Selection, cut, and add operations must change actual vertices/faces; color controls must apply to individual parts.
- The owner also wants a generated object split into independent printable parts. PATCH-057-A now adds simple capped plane cuts and separate validated STL export; slicer import of each part and the assembly remains required before claiming print readiness.
- Track these acceptance criteria across original PATCH-057 onward without renumbering the 120-item plan. Per-part flat color is implemented in inserted PATCH-057-B; inserted PATCH-057-C improves local model setup and low-VRAM fallback. Real inference, surface painting, arbitrary Boolean operations, semantic segmentation, durable project/history, hole repair, and slicer/print checks remain open until verified.

## Inserted PATCH-057-B — per-part flat color and OBJ/MTL export (2026-12-06)

- Added an undoable color picker for the selected 3D part. Color changes only that part's flat base material color, preserve alpha and geometry, and leave other scene objects unchanged.
- Added paired OBJ and MTL downloads with a separate MTL material for every part. Keep both files together to retain colors. STL remains the geometry-only print format and does not store color.
- Focused mesh/UI checks passed 41/41; syntax checks passed for the app, mesh editor, and both changed tests. Full CI is pending. The session did not have npm, so the full local Node suite could not run.
- Limits: no per-face/vertex paint, texture editing/export, or external OBJ/MTL viewer/slicer verification. The local workspace lacks configured TripoSR source, weights, and Python dependencies, so no photo-to-mesh inference was performed.
- GitHub Actions [run 47596481716](https://github.com/clawahmed-web/abshdy/actions/runs/47596481716) passed Node tests, backup verification, Android build, APK offline-permission verification, and source packaging. OCR [run 47596481735](https://github.com/clawahmed-web/abshdy/actions/runs/47596481735) passed. Release [preview-0ce7736e958f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0ce7736e958f) contains APK, source ZIP, and checksums. The full Node suite passed in CI; local `npm test` was unavailable.
- Limits: no per-face/vertex paint, texture editing/export, or external OBJ/MTL viewer/slicer verification. No real photo-to-mesh inference was performed.

## Inserted PATCH-057-C — local TripoSR setup and low-memory path (2026-12-06)

- Added a PowerShell helper that asks before downloading the official TripoSR source and pretrained weights to `%LOCALAPPDATA%\Abshdy`, outside the repository. It creates an isolated virtual environment, installs upstream Python requirements, downloads local weights, and can persist the three paths in the current Windows user's environment. GPU-enabled PyTorch must be installed first from the official PyTorch selector; the helper never adds model files or credentials to Git.
- Extended the safe readiness response to verify Python, Pillow/PyTorch imports, CUDA availability/VRAM, and that `run.py --help` can import the upstream CLI. It returns only versions, memory capability, and safe missing dependency names; it does not expose configured paths or run model inference.
- Added CUDA OOM retries with chunk sizes 256, 128, 64, and 32 before CPU fallback. The UI warns when detected VRAM is below the upstream ~6 GB default reference or CUDA is unavailable. This makes an attempt on 4 GB more practical but does not guarantee it will fit or finish.
- Focused local tests passed 49/49, including a mocked Python/CLI readiness probe, and six JavaScript syntax checks plus PowerShell parsing passed. The local loopback API integration check is blocked by Windows `EACCES`; full GitHub CI is pending. No real TripoSR model/inference, Lenovo run, slicer import, or physical print is verified.
- GitHub Actions [47598242709](https://github.com/clawahmed-web/abshdy/actions/runs/47598242709) and OCR [47598242711](https://github.com/clawahmed-web/abshdy/actions/runs/47598242711) passed. No real model inference or target-PC run has happened.
- Original PATCH-058 now adds local project save/load and durable undo/redo. The 120-item numbering is unchanged; next 3D priority remains a real photo-to-mesh run, then stronger geometry operations and slicer checks.

## Original PATCH-058 — local 3D project save/load (2026-12-06)

- Added versioned local JSON save/load for editable parts, geometry, names, transforms, material data, embedded texture bytes, selected part, and bounded undo/redo snapshots. Older history is trimmed to fit safe scene and file limits.
- Opening validates the local file and asks before replacing the current scene. It restores mesh/history state and clears temporary photo references; project data is never uploaded.
- Focused mesh/project/UI checks passed 48/48; app and project-module syntax checks passed. The full local suite is blocked by Windows loopback `EACCES`; GitHub Actions [47599712418](https://github.com/clawahmed-web/abshdy/actions/runs/47599712418) and OCR [47599712404](https://github.com/clawahmed-web/abshdy/actions/runs/47599712404) passed. Release [preview-f4e287dd29df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-f4e287dd29df) includes the APK, source ZIP, and checksums. Browser review is pending; no TripoSR inference, slicer, or print was tested.
## Inserted PATCH-065-A — paint selected 3D surface areas (CI and preview passed)

- The editor can apply an RGB color to the selected mesh faces. The operation changes saved mesh material data, is covered by undo/redo and project save/load, and clears the temporary face selection after painting.
- OBJ+MTL export writes per-face materials for painted areas. STL remains geometry-only and does not carry color.
- Focused editor, project, UI, viewer, and TripoSR UI checks passed 58/58. GitHub Actions [47610306406](https://github.com/clawahmed-web/abshdy/actions/runs/47610306406) passed Node tests, backup/package checks, Android build, and the no-Internet-permission check; OCR [47610306402](https://github.com/clawahmed-web/abshdy/actions/runs/47610306402) passed. Preview [preview-a747a86cca5e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-a747a86cca5e) includes APK, source ZIP, and SHA-256 sums.
- Face selection currently paints whole source faces, so polygon triangulation may color more than one visible triangle. Real TripoSR inference, browser review, slicer import, and a physical print remain unverified.

## Inserted PATCH-065-B — arbitrary-angle printable mesh cuts (CI and preview passed)

- The 3D splitter now accepts a local plane normal (X/Y/Z components) and a position along that normal. X, Y, and Z presets remain; the preview shows the projected position range and rejects a zero/invalid normal.
- The mesh is clipped on both sides, the cut contour is projected into a plane basis and capped, and both output pieces must pass the closed-mesh validation before the edit is accepted. Each piece remains editable and can be exported as its own STL.
- The focused editor, UI, print, project, viewer, and TripoSR UI checks passed 64/64. GitHub Actions [47611798221](https://github.com/clawahmed-web/abshdy/actions/runs/47611798221) passed Node tests, backup/package checks, Android build, and offline-permission checks; OCR [47611798215](https://github.com/clawahmed-web/abshdy/actions/runs/47611798215) passed. Preview [preview-381a52477f87](https://github.com/clawahmed-web/abshdy/releases/tag/preview-381a52477f87) contains the APK, source ZIP, and SHA-256 sums.
- It still creates two pieces per cut. Open or hollow cross-sections, cuts through existing vertices, and some ambiguous/complex contours are rejected. No slicer or physical print was tested; Boolean union/subtract is the next 3D gap.


## Inserted PATCH-065-C — split a model into multiple printable pieces (CI and preview passed)

- Added one edit that divides a selected closed mesh into 2–12 independently editable parts. The user sets the cut direction with the PATCH-065-B plane normal, chooses a starting offset and gap, and the editor places subsequent cuts across the remaining extent while shifting unsafe planes away from vertices.
- Every output part is capped and checked as a closed mesh before the scene changes. Face colors stay with their original surfaces, cap faces use the part's base color, and the complete operation is undoable as one step. Each selected part can be exported separately as STL.
- Focused mesh, UI, print, project, viewer, and TripoSR UI checks passed 65/65. CI [47612847483](https://github.com/clawahmed-web/abshdy/actions/runs/47612847483) passed Node tests, backup/package verification, Android APK build, and offline-permission checks; OCR [47612847507](https://github.com/clawahmed-web/abshdy/actions/runs/47612847507) passed. Preview [preview-251dbd7d8286](https://github.com/clawahmed-web/abshdy/releases/tag/preview-251dbd7d8286) contains the APK, source ZIP, and SHA-256 sums.
- Limits: the source must be a supported closed mesh; the operation is capped at 12 parts and rejects cuts that cannot be made safely. No slicer import, physical print, browser/device review, or real TripoSR inference was performed.
- This is an inserted patch and does not change the original 120-item numbering. Next 3D work is robust solid union/subtraction/intersection, followed by slicer validation and an actual local image-to-mesh run when the model is available.

## Inserted PATCH-065-G — multi-part 3MF export

- The local 3D studio exports the full scene as one 3MF while preserving each editable part as a separate build object, applying world transforms in millimeters, and storing face colors through the 3MF Materials extension.
- Export rejects open or invalid parts, limits scenes to 64 parts and 250,000 vertices/triangles, and caps output at 96 MiB. Tests verify ZIP entries and CRCs, XML escaping, separate objects, world coordinates, color references, and refusal of an open mesh.
- Focused 3D/UI checks passed 76/76. GitHub Actions [47619651797](https://github.com/clawahmed-web/abshdy/actions/runs/47619651797), OCR [47619651859](https://github.com/clawahmed-web/abshdy/actions/runs/47619651859), and preview [preview-b08a140dfd7d](https://github.com/clawahmed-web/abshdy/releases/tag/preview-b08a140dfd7d) passed. The release contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/SHA256SUMS.txt).
- No slicer import, printed part, actual TripoSR inference, or HONOR/Lenovo device run was performed. Slicer color support varies; embedded texture images are not exported.

## Inserted PATCH-065-H — download separate printable STL parts

- Added a local ZIP download for all scene parts, with one binary STL per part in world-space millimeters, safe and distinct filenames, and a parts manifest. The export refuses any open or invalid part, caps the scene at 64 parts and 250,000 total vertices/triangles, and limits the ZIP to 96 MiB.
- The common store-only ZIP writer supports text and binary entries and is shared by 3MF and STL export. Tests cover CRC values, ZIP directory records, distinct filenames, millimeter transforms, mesh closure, unsafe paths, duplicate entry names, size limits, and XML/3MF regression.
- Focused 3D/UI tests passed 80/80. CI [47620938069](https://github.com/clawahmed-web/abshdy/actions/runs/47620938069), OCR [47620938222](https://github.com/clawahmed-web/abshdy/actions/runs/47620938222), and preview [preview-68264ed5a4c4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-68264ed5a4c4) passed. The release contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-68264ed5a4c4/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-68264ed5a4c4/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-68264ed5a4c4/SHA256SUMS.txt).
- No slicer import or physical print was performed. STL does not preserve colors; the multi-object 3MF export may preserve material colors in compatible slicers. TripoSR weights and real target-device inference remain unverified.


## PATCH-068-H1
Manual text chat transfer; candidate CI passed; device QA pending.


## PATCH-068-H2
H2 implements encrypted text transfer using AES-256-GCM, random 16-byte salt, random 12-byte nonce, PBKDF2-HMAC-SHA256 at 600,000 iterations and authenticated fixed version header. Shared binary .abchat format; passphrase 12–128 printable ASCII characters for Android/Web consistency, never intentionally persisted or sent. Old plaintext import remains possible after explicit warning. Android merge accepts identical histories or exact prefix extensions only; conflicts leave local history untouched. Web import still creates a new conversation. Independent Python-generated interop vector is tested on both implementations, plus tamper/wrong-passphrase and merge checks. No cloud sync or real handset validation yet. Candidate CI pending.


## PATCH-071 follow-up — persistence failure rollback regression

- The serialized save queue now recovers after a rejected write instead of remaining permanently rejected for the lifetime of the process.
- Integration fault injection makes the store destination unreplaceable during enrollment and invitation revocation, verifies rollback, restores the store, and checks that subsequent writes succeed. Persisted JSON is checked for absence of raw invite/device tokens.
- Baseline PATCH-071 run 51069902395 passed Node, backup, and Android; Chromium 51069902397 passed. These are pre-follow-up results; exact-head CI is pending.
- Multi-process transaction/locking is not implemented. No production multi-instance guarantee is claimed.

## PATCH-073 — trusted reverse-proxy and worker HTTPS guard

- Forwarded HTTPS is trusted only from loopback when `ABSHDY_TRUST_PROXY=true`, or from exact proxy peer IPs in the allowlist. Spoofed and ambiguous forwarded-protocol headers fail closed.
- Worker enrollment and runtime share strict URL validation: remote endpoints require HTTPS; only explicit loopback HTTP is allowed; embedded credentials and URL paths/query/fragments are rejected.
- Worker-to-server requests refuse redirects so one-time invites, device tokens, and request bodies cannot be forwarded to downgrade or cross-origin targets.
- Automated tests cover proxy trust, URL policy, redirect refusal, and existing TLS certificate validation fixtures. A real public-certificate reverse-proxy deployment still needs operator verification.


## PATCH-077 follow-up — worker heartbeat recovery

- Extracted the worker heartbeat scheduler into `lib/worker-heartbeat.mjs`. It sends immediately, schedules the normal cadence after success, retries transient failures after 5 seconds, prevents overlapping requests, and cancels future attempts on stop.
- Integrated the scheduler into `workers/ollama-worker.mjs`; failed scheduler heartbeats are no longer swallowed until the next fixed 20-second interval.
- Added real loopback HTTP tests using the production `workerFetch` wrapper for a 503-then-success recovery, single-flight behavior when requests are slow, and cancellation of a pending retry.
- This remains a controlled scheduler/HTTP fixture, not a spawned full worker process, a second device, live Ollama, or a physical handset.
- Exact-head CI for this follow-up is pending. Continue PATCH-077 with worker-process lifecycle coverage only if a safe injectable entry point can be added without triggering token-file reads on import; then proceed to PATCH-078.


## PATCH-078 — concurrent worker claim regression

- Added simultaneous authenticated poll coverage for a single queued job; exactly one poll must receive it and the other must receive an empty result.
- Same-process API regression only. Multi-process worker fleets, lease expiry, timeout/retry/cancellation and second-device testing remain open.
- Exact-head CI pending; see [PATCH-078.md](PATCH-078.md).


## PATCH-079 — worker identity rotation

- Added owner-only token rotation for active enrolled devices; old token rejected, replacement token returned once, only hash persisted.
- Queued/running jobs for the device are failed on successful rotation; persistence errors restore the prior in-memory state.
- Integration tests cover credential invalidation, replacement acceptance and no plaintext token at rest.
- Exact-head GitHub Actions pending; no physical worker or live Ollama test claimed.


## PATCH-080 — production TLS/proxy deployment review

- Added a same-host Nginx example that redirects HTTP to HTTPS, terminates TLS 1.2/1.3, overwrites forwarding headers, proxies only to 127.0.0.1:8787, and disables response buffering for streams.
- Added static configuration tests and an operator checklist for proxy trust, certificate renewal, firewall boundaries, secrets, logs, backups and recovery.
- PATCH-080 exact-head CI pending. The tests inspect the template only; no live Nginx, public certificate, DNS, firewall, remote worker, or production backup/restore is claimed.


## PATCH-080 — production TLS/proxy deployment example (exact-head CI verified)

- Exact head `ce9983f42243d41ab3066a8cb1de9e779d43b09b` passed V120 run [51356914450](https://github.com/clawahmed-web/abshdy/actions/runs/51356914450): Node **300 total; 298 passed, 0 failed, 2 skipped**, syntax, backup restore, and source packaging.
- Android debug/unified APK builds, model and permission checks, unified identity/permission/model verification, and artifact uploads passed. Preview publication was skipped by workflow conditions.
- Static config assertions do not establish live Nginx, public certificate/DNS, firewall, remote worker, or off-host backup/restore readiness. PR #23 remains Draft and unmerged.


## PATCH-081 — injectable worker runtime and lifecycle regression (candidate)

- Added an import-safe CLI entrypoint and an injectable worker runtime for polling, heartbeat, local model execution, result reporting and abort-aware shutdown.
- Added controlled tests for transient scheduler recovery, successful job completion, local model failure reporting, heartbeat stop, redirect rejection, invalid URL fail-closed behavior, and import safety.
- Exact-head CI pending. These are injected in-process fixtures, not a spawned worker process, live Ollama, remote device or physical handset test.


## PATCH-082 — pre-aborted worker shutdown

- Prevents misleading online status and background heartbeat/poll activity when the runtime starts with an already-cancelled AbortSignal.
- Adds tests for side-effect-free pre-aborted startup and prompt abort-aware delay completion.
- In-process fixture only; process-signal delivery, scheduler lease cleanup, live Ollama and physical device behavior remain open.


## PATCH-084 — graceful worker process-signal shutdown

- Added a side-effect-free signal-handler installer. The executable worker maps SIGINT and SIGTERM to its AbortController and unregisters both listeners in finally.
- Added EventEmitter tests for SIGINT, SIGTERM, single abort delivery, idempotent cleanup, and invalid dependencies.
- Unit-level only: no OS-delivered signal, spawned worker, live Ollama, remote scheduler or physical handset test is claimed. Exact-head V120 CI pending.
- Next: verify exact-head CI, then implement a controlled spawned-process shutdown test if the CI environment supports it; keep scheduler lease expiry/recovery explicitly separate.


## PATCH-085 — spawned-process signal integration (candidate; CI pending)

- Adds an OS-level signal-delivery test using a child Node process for SIGINT and SIGTERM. The child installs the production signal bridge and exits only after AbortSignal cleanup.
- POSIX-only; Windows skips due to different signal semantics. Does not claim full worker, Ollama, scheduler, or physical-device coverage.
- Candidate branch: `chatgpt/patch-085-os-signal-process-tests`; based on PATCH-084. Exact-head CI pending.


## PATCH-086 — isolated worker job lease state machine (candidate)

- Added unique lease IDs, worker ownership, bounded expiry, expiry reclaim, stale-owner rejection, and terminal lease metadata cleanup in a pure module.
- Tests cover exclusive claim, non-expired protection, reclaim, stale worker rejection, successful current-owner completion, and invalid inputs.
- This is groundwork only: server claim/result routes and worker protocol are not integrated yet. No production lease recovery or multi-process guarantee is claimed. Exact-head CI pending.


## PATCH-087 — worker lease HTTP integration (candidate; exact-head CI pending)

- Integrated the PATCH-086 lease state machine into device polling and result submission.
- Device polling reclaims expired leases, issues a fresh lease ID and expiry, and persists the claim before returning the payload.
- Result submission requires the current lease ID; missing, expired, or stale lease IDs are rejected with HTTP 409.
- Worker runtime forwards the lease ID for both successful and failed model results.
- Claim/completion persistence errors restore the prior in-memory job object.
- Tests assert claim lease metadata, reject missing-lease submissions, and accept the matching lease.
- Single-process persistence only; multi-process atomicity, live Ollama, remote worker, and physical handset remain unverified.


## PATCH-088 — HTTP lease expiry and stale-result regression

- Added loopback HTTP coverage for lease expiry and reclaim through `/api/devices/next`.
- Confirms a replacement lease is distinct, stale result submission returns HTTP 409, and the current lease completes the job.
- Exact-head CI pending; single-process fixture only. Cross-process locking, live Ollama, remote worker and physical handset remain unverified.


## PATCH-089 — worker lease persistence rollback (candidate)

- Injects storage replacement failures during `/api/devices/next` and `/api/devices/jobs/:id/result`.
- Verifies claim rollback removes the tentative lease, completion rollback preserves the still-valid lease and avoids committing a result, and retries succeed after storage is restored.
- Single-process HTTP fixture only; no cross-process locking, crash-durable distributed transaction, live worker, Ollama, or physical handset claim.
- Exact-head CI pending.


## PATCH-090 — worker lease restart recovery (candidate)

- Added a loopback HTTP test that claims a job, restarts the server against the same data directory, confirms the valid lease is not redelivered, and completes the job with the original lease ID.
- Exact-head CI pending. Orderly single-process restart only; crash durability and multi-process coordination remain open.


## PATCH-091 — expired worker lease reclaim after restart (candidate)

- Tests a running job whose persisted lease expires while the server is stopped, then verifies reclaim after restart with a new lease ID.
- Confirms the stale lease is rejected with HTTP 409 and the replacement lease can complete the job.
- Deterministic temporary-store fixture only; crash durability, multi-process coordination and exactly-once inference remain unverified.
- Exact-head CI pending.

## PATCH-092 — single-writer data directory protection (candidate)

- Adds an atomic lock directory before loading the store; a second server process sharing the same data directory is rejected.
- Release verifies a random ownership token; orderly server close waits for release before invoking its callback.
- Tests cover contention, release/reacquire, idempotence, ownership mismatch and server startup refusal.
- A hard crash may leave a stale lock. No automatic stealing; an operator must verify the old process is gone before manual cleanup.
- Exact-head CI pending. No multi-writer/distributed guarantee, live Ollama, remote worker, or physical handset claim.


## PATCH-093 — release single-writer lock after startup failure (candidate)

- Moved makeApp into the startup lock cleanup boundary so a synchronous initialization error also releases the lock.
- Added a loopback integration test for EADDRINUSE: failed startup must remove its lock, and a later startup must succeed with the same data directory.
- Exact-head CI pending. This is orderly startup-failure cleanup only; no stale-lock auto-recovery, multi-writer, crash durability, live Ollama, remote worker or physical handset is claimed.


## PATCH-094 — incomplete lock metadata fails closed

- Separated lock directory creation from owner metadata persistence.
- Only lock-directory EEXIST is translated to ABSHDY_DATA_DIRECTORY_LOCKED.
- Owner metadata write failure preserves the incomplete lock and original error; it is not silently removed.
- Added fault-injection regression proving second acquisition is rejected until explicit operator cleanup.
- Exact-head CI pending. No stale-lock auto-recovery, multi-writer, network-filesystem or crash-durability guarantee is claimed.

## PATCH-095 — read-only lock inspection

Adds non-mutating lock diagnostics with token redaction, symlink rejection and no PID-liveness inference. Exact-head CI pending. Does not automatically recover stale or incomplete locks.


## PATCH-096 — safe owner-record inspection

- Hardened the read-only inspector against a symlinked owner record using O_NOFOLLOW where supported and device/inode identity checks.
- Added a 16 KiB owner-record limit to bound diagnostic reads.
- Added regression tests for symlinked owner metadata and oversized records.
- Exact-head CI pending. No automatic stale-lock recovery or PID-liveness inference.


## Inserted PATCH-097 — exact owner metadata size boundary (2026-12-28)

- Added a deterministic test that pads valid JSON to exactly 16 KiB and confirms the read-only inspector accepts it without exposing the token.
- Complements PATCH-096's greater-than-16-KiB rejection test and locks in the inclusive boundary.
- Exact-head GitHub Actions pending; no local test execution claimed. No Android permissions, app-control behavior, lock deletion, PID liveness inference, or automatic recovery changed.


# PATCH-098-F1 — reconcile worker lease restart tests

## Root causes confirmed from exact-head Node logs

- The expired-lease HTTP regression restarted the server, which intentionally recreates the in-memory owner session map. The test then used the pre-restart owner cookie and received HTTP 401 for an owner-only job-creation request. The worker bearer token is separate and remains persisted.
- The persistence rollback regression asserted absent optional lease/result properties were exactly `undefined`, while persisted JSON may normalize absent fields to `null`.
- The restart regression inspected the raw store and expected plaintext result text, although worker results are encrypted at rest with AES-256-GCM. The authenticated admin detail endpoint decrypts the result for authorized inspection.
- The expired-lease-after-restart regression inherited the expired owner cookie after a prior server restart and attempted an owner-only job-creation request before re-authenticating.

## Changes

- Re-authenticate the owner after server restarts before owner-only API operations; do not weaken or persist in-memory sessions to satisfy tests.
- Use nullish assertions for optional persisted lease/result fields.
- Assert the stored result remains an encrypted object, then verify the authenticated admin job-detail endpoint returns the decrypted result.
- Preserve worker bearer-token authentication and stale-lease rejection.

## Verification

- PATCH-098 exact-head run 52257123953: Node completed 334 tests: 328 passed, 4 failed, 2 skipped; Android preview passed.
- Confirmed failures: expired HTTP lease test HTTP 401 vs 201; rollback test null vs undefined; restart test encrypted object vs plaintext; expired lease restart test HTTP 401 vs 201.
- PATCH-098 signal tests 316–320 passed in the same run.
- F1 exact-head Node, backup/source packaging, Android and Chromium Actions are required. No local execution or physical-device test is claimed.

## Safety and limitations

Authorization checks remain unchanged. Owner sessions remain in-memory and require login after server restart. Worker tokens remain hashed at rest. No Android permissions or app-control behavior changed; banking, wallet and payment apps remain excluded; no lock/accessibility bypass. No live Ollama, remote worker, or physical handset test is claimed.

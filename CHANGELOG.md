## Unreleased — PATCH-101

- Add source-level Node contracts for viewport metadata, semantic shell landmarks, keyboard-visible focus, responsive breakpoints, reduced-motion handling, dialog semantics and live status regions.
- Browser-driven visual QA is not claimed; exact-head Node CI is pending.

## PATCH-100 — exact-head CI verified

- Add concise bilingual network-mode dialog copy and explicit screen-reader descriptions for unavailable, offline and online-tools states.
- Add JVM coverage for the three accessibility descriptions and compact bilingual explanation. TalkBack, font scaling, RTL and physical small-screen review remain open. Exact-head run 53167216181 passed Node and Android preview jobs.

## PATCH-099 — exact-head CI verified

- Add a shared offline/online transition result for Android's master network gate and independent direct-web/peer grants.
- Offline selection clears both service grants; returning online does not silently re-enable them. The actual Offline button now uses this policy before persisting the cleared state.
- Expand network-mode JVM tests from three to six, including no-INTERNET fail-closed behavior, independent grants, session reset and labels.
- Exact-head GitHub Actions run 53165673953 passed Node tests, Android debug/unified APK builds, JVM and connected-unit test tasks, model and manifest permission checks. Physical-device QA remains open.

## Unreleased — PATCH-080

- Add a same-host Nginx TLS termination example that keeps Abshdy bound to loopback, overwrites forwarded headers, and preserves streamed responses.
- Add static regression checks and an operator checklist. No live deployment or public-certificate validation is claimed.

## Unreleased — PATCH-078

- Added a regression asserting simultaneous authenticated worker polls cannot receive the same queued job twice.
- Runtime scheduler behavior is unchanged; broader fleet/load/timeout/retry/cancellation work remains open.

## Unreleased — PATCH-077

- Added scheduler integration coverage for authenticated worker heartbeat routing-profile persistence and normalization. Worker-process reconnect/retry verification remains pending.

## PATCH-070 — low/high hardware recommendation fixtures (candidate; CI pending)

- Add deterministic low-end 4 GiB GPU, high-end 12 GiB GPU, and 32 GiB RAM-fallback fixtures for the existing advisory model-fit policy.
- Assert exact budget selection, one-byte-over rejection, unknown-resource fail-closed behavior, and no mutation of the installed model list.
- This validates recommendation boundaries only; it does not establish runtime fit, inference speed, GPU offload, or device measurements.
- Stacked on PATCH-069; exact-head GitHub Actions pending.

# Changelog

## PATCH-069 — persistent manual local-model choice (candidate; browser QA pending)

- Preserve a user's explicit installed local-model selection in this browser across status refreshes and page reloads; the explicit selection takes priority over the hardware-based suggestion.
- Explain the suggested model's conservative memory basis (VRAM or effective RAM) and headroom, and clearly label the active choice.
- Add a one-click return to the current recommendation. A stale saved model is discarded if it is no longer installed.
- Add pure selection-policy tests for user override, current-selection preservation, recommendation fallback, and empty model lists. No model is downloaded or selected on the server; no remote inference or new permission is introduced.
- Browser/manual Android QA and CI remain pending; do not mark fully accepted yet.

## PATCH-068-H2 — encrypted chat transfer (pending verification)

H2 implements encrypted text transfer using AES-256-GCM, random 16-byte salt, random 12-byte nonce, PBKDF2-HMAC-SHA256 at 600,000 iterations and authenticated fixed version header. Shared binary .abchat format; passphrase 12–128 printable ASCII characters for Android/Web consistency, never intentionally persisted or sent. Old plaintext import remains possible after explicit warning. Android merge accepts identical histories or exact prefix extensions only; conflicts leave local history untouched. Web import still creates a new conversation. Independent Python-generated interop vector is tested on both implementations, plus tamper/wrong-passphrase and merge checks. No cloud sync or real handset validation yet. Candidate CI pending.

H1 reconciled candidate 49681959740 (Node and Android) and 49681959800 (Chromium) passed; promoted ad078ba to develop. Release and physical handset checks pending.

## PATCH-068-H1 — chat transfer (candidate CI verified)

- H1 introduces manual local text history transfer between Android and authenticated Web using versioned JSON (up to 40 messages, 6000 characters each, 1.5 MB file). Explicit file picker and consent. No automatic network sync, no credentials/settings/attachments exported, no model execution during import. Web import creates a new conversation owned by the current account; Android import requires an empty history and rechecks before applying. Files are plaintext: user must store and transfer securely. Tests cover validation, limits, owner isolation and preserving existing chats. Candidate runs 49676742972 (Node and Android) and 49676742899 (Chromium) passed; physical file-picker/round-trip QA pending.

## PATCH-068-G6 — integration QA (candidate CI verified)

G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. G6 candidate CI 49675296636 passed Node (including real loopback TLS fixture) and Android; Chromium 49675296701 passed. Promoted ca827b2 to develop. G5 unified APK publication 49675131129 succeeded. Physical phone/real assistant QA remains pending.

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

## Inserted PATCH-068-D3A — bundled default text model (CI verified)

- Owner requests a usable bundled model instead of manually importing it. Android preview CI downloads pinned Apache-2.0 Qwen3-0.6B INT4 no-think LiteRT-LM (347,251,840 bytes), verifies size and SHA-256, includes attribution/license, and verifies the packaged bytes. No weights committed; no app INTERNET permission. On first launch the app streams the included model into private storage, checks hash and size, preserves existing models and explicit deletion, and reports progress. Setup remains actionable without a model; lean builds route to import. Two JVM test groups for verified copy and rejection of malformed/cancelled copies. CI [49581204987](https://github.com/clawahmed-web/abshdy/actions/runs/49581204987) passed Android unit tests, APK build, bundled-model checksum verification, absence of INTERNET permission, Node tests and publication. [OCR 49581204940](https://github.com/clawahmed-web/abshdy/actions/runs/49581204940) passed. [Release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e1c8b5a52c91) published a 397,194,315-byte APK. Actual first launch/inference and Send on a device remain unverified.

## Inserted PATCH-068-D3 — character movement and placement (CI verified)

- Adds locally persisted small/medium/large avatar size, left/right/center header placement, gentle/normal/lively motion speed, and optional touch reactions. The five vector characters now use state-dependent eye/brow/mouth poses, periodic blinking, bounded gaze tracking during touch, brief reaction highlights, and subtle movement; no actual emotion detection, audio phoneme lip-sync, 3D rig or system overlay. Layout caps size and falls back from center on short screens; system/user motion disablement is honored. Customization previews size, placement, speed and state before save. Four JVM policy test groups cover defaults, bounds, reduced motion and state poses. D3 CI [49579689248](https://github.com/clawahmed-web/abshdy/actions/runs/49579689248) passed Android, Node and publication; [OCR 49579689126](https://github.com/clawahmed-web/abshdy/actions/runs/49579689126) passed. Physical visual/touch validation remains pending. No additional permissions or memory work.

## Inserted PATCH-068-D2 — home dashboard and navigation (CI verified)

- Adds a native four-page shell (Home/Dashboard, Chat, Tools, Settings) with bottom navigation and Home back behavior. Dashboard shows actual operation state, local history count and model-file readiness without claiming inference was verified. Tools reuse existing camera/screenshot, dictation and explicit command flow; settings retain model import/delete, chat clearing and appearance. Chat draft survives page switches; voice stops when leaving chat. Keyboard and short-height layouts compact Chat; themes apply to all pages. Four JVM policy test groups cover navigation, readiness, vision gating and compact layout. No new permissions or memory features. D2 CI [49578539158](https://github.com/clawahmed-web/abshdy/actions/runs/49578539158) passed Node tests, backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49578539021](https://github.com/clawahmed-web/abshdy/actions/runs/49578539021) passed. [D2 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-84c5c78ea4db) published 49,937,365-byte APK. Physical navigation/layout remains unverified.

## Inserted PATCH-068-D1 — chat interface and customization studio (CI verified)

- Adds native chat bubbles with selectable bilingual text, a compact composer, direct vision/command shortcuts, keyboard-aware compact mode on Android 11+, three persisted themes and three font sizes. Adds cat and turtle vector avatars, live customization preview for all five runtime states, color/style/name/motion selection and reset-before-save. Preserves prior local-only inference, permissions and history. Four JVM policy test groups added; D1 CI [49577235654](https://github.com/clawahmed-web/abshdy/actions/runs/49577235654) passed Node 250/252 (2 skipped, 0 failures), backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49577235694](https://github.com/clawahmed-web/abshdy/actions/runs/49577235694) passed. [D1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd1915152fe6) published a 49,920,981-byte APK. Physical layout and customization behavior remain unverified.

## Inserted PATCH-068-D — Android interactive avatar (CI verified)

- Adds a compact native Android header and collapsible tool panel; original vector robot, orb and fox characters, four accents, editable display name and optional motion persisted locally. Listening uses recognizer callbacks, speaking uses TTS utterance callbacks (stale utterances ignored), thinking tracks text/image inference and working tracks other busy operations. Animation pauses offscreen and respects disabled system animations. Four JVM policy test groups cover state priority, profile defaults/limits, and stale speech events. No extra permissions or third-party assets. D CI [49575517088](https://github.com/clawahmed-web/abshdy/actions/runs/49575517088) failed initially due Maven Central HTTP 429; retry passed Android unit tests, APK build, no-INTERNET permission and publishing. Node 250/252 (2 skipped, 0 failures), backup and [OCR 49575516928](https://github.com/clawahmed-web/abshdy/actions/runs/49575516928) passed. [D preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-afd60d87aabf) published 49,920,981-byte APK. Physical layout and audio animation remain unverified.

## Inserted PATCH-068-C1 — full camera and one-shot capture (CI verified)

- Adds full-size camera capture via EXTRA_OUTPUT and a non-exported temporary-file provider, with bounded JPEG decoding and 8 MiB model input limit; adds one-shot MediaProjection after fresh system consent, foreground notification/cancel, 4-second delay, 12-second timeout, one in-memory result, and explicit review before local inference. No internet permission, root, accessibility, or continuous recording. Three new JVM test groups and eight-route regression. CI [49572453965](https://github.com/clawahmed-web/abshdy/actions/runs/49572453965) passed Node 250/252 (0 failures, 2 skipped), backup, Android JVM tests, APK build, no-INTERNET permission and publication. [OCR 49572453982](https://github.com/clawahmed-web/abshdy/actions/runs/49572453982) passed. [C1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-662447b93d02) published 49,904,597-byte APK. Physical camera/screen/model validation remains pending. OEM camera, orientation, selected-app capture and cancellation must be checked.

## Inserted PATCH-068-C — camera and static screenshot (CI verified)

- Adds six explicit source/task routes for file, system-camera thumbnail, and user-selected saved screenshot with OCR or description. Confirmation is required before local inference; camera preview is low resolution, screenshots are static, not live. The existing 8 MiB/dimension gates and compatible LiteRT-LM vision-model requirement remain. Unexpected/cancelled activity results are rejected. No images/results added to chat history. No new permission or Mark source copied. Four JVM test groups added. CI [49568308473](https://github.com/clawahmed-web/abshdy/actions/runs/49568308473) initially failed because Maven Central returned HTTP 429; retry passed Android JVM tests, APK build, no-INTERNET permission check and release publication. Node 250/252 (2 skipped, 0 failed), backup and [OCR 49568308527](https://github.com/clawahmed-web/abshdy/actions/runs/49568308527) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d732170376bf) published the APK. Device inference remains unverified.

## Inserted PATCH-068-B — local Android commands (CI verified)

- Adds explicit bilingual local commands for clock/date, battery, app-volume storage, Android settings (general/Wi-Fi/Bluetooth/display/sound) and media volume (0–100%, confirmation plus readback). Commands need no AI model; recognized speech remains an editable draft. Unsupported input, arbitrary intents/URLs, compound commands, and model-generated actions are rejected. Four JUnit test groups added. CI [49565337948](https://github.com/clawahmed-web/abshdy/actions/runs/49565337948) verified 250/252 Node tests (2 skipped, 0 failed), backup, Android JVM tests, APK build and absence of INTERNET permission. [OCR 49565337934](https://github.com/clawahmed-web/abshdy/actions/runs/49565337934) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8669636afb19) published the 49,887,957-byte APK. Physical command tests remain pending.

## Inserted PATCH-068-A — Android local voice (CI verified)

- Inserted PATCH-068-A adds opt-in Android on-device dictation (Android 12+, installed recognition service/language), review-before-send, and explicit playback of the last reply using installed non-network TTS voices. No Internet permission or hosted provider is added. Four JVM test cases were added. PATCH-068-A CI verified: [49564455141](https://github.com/clawahmed-web/abshdy/actions/runs/49564455141) passed 250/252 Node tests (2 skipped, 0 failures), backup, Android JVM tests, APK build and no-INTERNET-permission check. [OCR 49564455130](https://github.com/clawahmed-web/abshdy/actions/runs/49564455130) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e21f8e8b135e) published the 49,871,525-byte APK; physical on-device speech and airplane-mode verification remain pending.

## PATCH-068 — TripoSR model download space check

- Windows TripoSR setup reports the official checkpoint size and checks free space before downloading model files. It pins the tested model revision, reuses matching SHA-256 files, and checks space again immediately before the transfer.
- 15/15 focused 3D UI tests, Windows disk and checksum fixtures, and PowerShell syntax checks passed. On the Windows verification host, the downloaded official assets matched the manifest and the plan reported zero bytes to download. [CI 47653223561](https://github.com/clawahmed-web/abshdy/actions/runs/47653223561), [OCR 47653223646](https://github.com/clawahmed-web/abshdy/actions/runs/47653223646), and [Preview preview-d8215f12d8dd](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d8215f12d8dd) passed.

## PATCH-067 — Apple and AMD graphics reporting

- The local hardware status reports Apple Silicon unified memory, AMD graphics on Windows or Linux, and NVIDIA VRAM. Linux can report AMD's driver-provided memory measurement. Windows identifies the AMD adapter by PCI vendor ID and leaves its memory unmeasured. The Web status shows the matching label.
- 14/14 focused hardware tests and JavaScript syntax checks passed. Fixtures covered Apple Silicon, AMD on Linux and Windows, and NVIDIA preference. A Windows probe on the verification host detected NVIDIA and reported 6 GB of VRAM. [CI 47652616492](https://github.com/clawahmed-web/abshdy/actions/runs/47652616492), [OCR 47652616522](https://github.com/clawahmed-web/abshdy/actions/runs/47652616522), and [Preview preview-bd642646c064](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd642646c064) passed.

## PATCH-066 — automatic local worker routing

- Admin can route a text task to an enrolled local worker automatically. Workers report their current local Ollama models and estimated memory budget. The scheduler uses fresh reports and compatible installed models, then prefers estimated memory fit and a shorter queue. Manual device selection is still available.
- 3/3 focused tests and syntax checks passed. The real worker program announced its inventory, claimed a routed task, and reported completion through the temporary loopback app with a simulated Ollama response. [CI 47651957722](https://github.com/clawahmed-web/abshdy/actions/runs/47651957722), [OCR 47651957747](https://github.com/clawahmed-web/abshdy/actions/runs/47651957747), and [Preview preview-33c52a1c29d3](https://github.com/clawahmed-web/abshdy/releases/tag/preview-33c52a1c29d3) passed.

## Inserted PATCH-065-R — verify real local image-to-3D on Windows

- Fixed two Windows reconstruction blockers: skip initialization for unused background removal, and create TripoSR's per-image output directory before each reconstruction attempt.
- The [upstream chair image](https://github.com/VAST-AI-Research/TripoSR/blob/107cefdc244c39106fa830359024f6a2f1c78871/examples/chair.png) reconstructed from verified official model weights on Windows with Python 3.12.3 and PyTorch 2.15.0+cpu. The runner measured 94.255 seconds on four CPU threads. The editable mesh had 9,134 vertices and 18,268 colored triangles. Its normalized dimensions were 57.24 × 51.93 × 100.00 mm. Vertex editing and whole-part recoloring passed.
- The closed model exported as STL and 3MF. The printer planner split it on X and Z into three closed pieces for a sample 46.94 × 52.93 × 82.00 mm build volume. Trimesh independently confirmed all STL pieces were closed and fit. The split 3MF contained three build items, millimeter units, and 10,943 color entries.
- 25/25 focused local tests and JavaScript and PowerShell syntax checks passed. [CI 47651011704](https://github.com/clawahmed-web/abshdy/actions/runs/47651011704), [OCR 47651011683](https://github.com/clawahmed-web/abshdy/actions/runs/47651011683), and [Preview preview-bb0cbf64a7f2](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bb0cbf64a7f2) passed.

## Inserted PATCH-065-Q — printer-fit split on multiple axes

- The print planner can preview cuts for a closed part that exceeds the entered build volume on more than one world axis. It checks each resulting part for closure and size before offering Apply. The preview shows cut positions and dimensions. One undo restores the original scene.
- 71/71 focused print, mesh, and UI tests passed. [CI 47649940531](https://github.com/clawahmed-web/abshdy/actions/runs/47649940531), [OCR 47649940410](https://github.com/clawahmed-web/abshdy/actions/runs/47649940410), and [Preview preview-453d3f7e3ad4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-453d3f7e3ad4) passed.
- The planner offers up to 12 pieces and can fall back to manual cuts for complex cross-sections. The Windows TripoSR sample, slicer review, and physical printing remain open.

## Inserted PATCH-065-P — keep reconstructed colors editable

- The editor imports normalized RGB from colored OBJ vertices, including TripoSR output, into editable per-face colors. The existing surface paint and print export retain those colors. An explicit whole-part color action is undoable.
- 62/62 focused mesh, OBJ, and UI tests and JavaScript syntax checks passed. [CI 47630215740](https://github.com/clawahmed-web/abshdy/actions/runs/47630215740), [OCR 47630215724](https://github.com/clawahmed-web/abshdy/actions/runs/47630215724), and [Preview preview-5b62752e3463](https://github.com/clawahmed-web/abshdy/releases/tag/preview-5b62752e3463) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/SHA256SUMS.txt).

## Inserted PATCH-065-O — prepare TripoSR for offline Windows reconstruction

- Windows setup caches the DINO encoder configuration for offline TripoSR. Reconstruction and readiness share the same cache. A new optional CPU surface extractor uses a prebuilt wheel, and the setup uses compatible Python packages.
- The Windows-focused suite passed 23/23, including the local readiness endpoint and a missing/present DINO configuration fixture. The setup parser, three path-guard cases, and relevant JavaScript and Python syntax checks passed. [CI 47629336216](https://github.com/clawahmed-web/abshdy/actions/runs/47629336216) passed on attempt 2 after Maven Central returned HTTP 429 to the APK build in attempt 1. [OCR 47629336293](https://github.com/clawahmed-web/abshdy/actions/runs/47629336293) passed.
- [Preview preview-3b562fa5ae58](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3b562fa5ae58) includes [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/SHA256SUMS.txt). The Windows verification environment is still downloading the checkpoint and dependencies. Device performance, the Android 3D experience, slicer compatibility, and printing remain unverified.

## Inserted PATCH-065-N — preview cuts to fit the printer

- The web editor previews cut planes and the dimensions of every resulting part if a closed mesh exceeds the printer's build volume on one world axis. It measures the actual capped meshes before enabling Apply. One undo restores the source part.
- Focused print, mesh, and UI checks passed 78/78. [CI 47627861377](https://github.com/clawahmed-web/abshdy/actions/runs/47627861377), [OCR 47627861397](https://github.com/clawahmed-web/abshdy/actions/runs/47627861397), and [Preview preview-58f5f9ad996e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-58f5f9ad996e) passed.
- Automatic planning supports one oversized axis and up to 12 pieces. Complex sections may still require manual cuts. A slicer and a physical print remain unverified.

## Inserted PATCH-065-M — opt-in CPU PyTorch setup for TripoSR (CI and preview passed)

- Added the Windows `-InstallCpuPyTorch` option for official CPU-only PyTorch/TorchVision wheels when PyTorch is unavailable in the isolated environment; a working install is kept. Added bilingual UI guidance and the command example.
- Focused tests 13/13, PowerShell parsing, full Node CI, Android build/offline-permission check, Preview packaging, and OCR passed. [CI run 47626188005](https://github.com/clawahmed-web/abshdy/actions/runs/47626188005), [OCR run 47626188040](https://github.com/clawahmed-web/abshdy/actions/runs/47626188040).
- Preview [preview-71975225a6b4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-71975225a6b4) includes [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-V120-source.zip), and [SHA-256 checksums](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/SHA256SUMS.txt). No TripoSR model was downloaded or run locally.


## Inserted PATCH-065-L — place a selected part on the printer bed (CI and preview passed)

- Added centered and corner bed-origin options. Placement requires a closed part that fits the entered dimensions in its current orientation; it translates only the selected part, preserves its mesh and material, and is undoable.
- Focused mesh/print/UI tests passed 63/63 locally and JavaScript syntax checks passed. Full Node CI [47624946696](https://github.com/clawahmed-web/abshdy/actions/runs/47624946696), OCR [47624946690](https://github.com/clawahmed-web/abshdy/actions/runs/47624946690), Android build, and Preview publishing passed.
- Preview [preview-6fa019f63b9a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-6fa019f63b9a) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/SHA256SUMS.txt).
- No slicer validation, physical print, TripoSR inference, or target-device run was performed.

## Inserted PATCH-065-K — apply printer orientation in the 3D editor (CI and preview passed)

- Added a selector and action to apply a fitting 90-degree axis permutation to the selected part. The updated transform preserves the part's world-space center, scale, mesh, and colors, and records the change for undo/redo and project save.
- Focused mesh/editor/print tests passed 61/61 locally and JavaScript syntax checks passed. Full Node CI [47624163783](https://github.com/clawahmed-web/abshdy/actions/runs/47624163783), OCR [47624163778](https://github.com/clawahmed-web/abshdy/actions/runs/47624163778), Android build, and Preview publishing passed.
- Preview [preview-9301045b32e8](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9301045b32e8) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-9301045b32e8/SHA256SUMS.txt).
- No slicer validation or physical print was performed. TripoSR inference and target-device testing remain unverified.

## Inserted PATCH-065-J — 90-degree printer orientation suggestions (CI and preview passed)

- The print check now evaluates all six X/Y/Z axis permutations and lists those that fit the entered printer bed, including the resulting dimensions.
- Suggestions are advisory; they do not rotate or edit the mesh and do not check angled rotations, supports, slicer margins, or material settings.
- Focused printer/UI tests passed 8/8 locally and JavaScript syntax checks passed. The broader 3D suite had 106 passes and one loopback API check blocked by Windows EACCES; full Node CI [47623269710](https://github.com/clawahmed-web/abshdy/actions/runs/47623269710), OCR [47623269711](https://github.com/clawahmed-web/abshdy/actions/runs/47623269711), and preview [preview-9cd5a23ba349](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9cd5a23ba349) passed.
- The preview contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/SHA256SUMS.txt). TripoSR inference, slicer testing, and physical printing remain unverified.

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

## Inserted PATCH-065-C — split a model into multiple printable pieces (CI and preview passed)

- Added one edit that divides a selected closed mesh into 2–12 independently editable parts. The user sets the cut direction with the PATCH-065-B plane normal, chooses a starting offset and gap, and the editor places subsequent cuts across the remaining extent while shifting unsafe planes away from vertices.
- Every output part is capped and checked as a closed mesh before the scene changes. Face colors stay with their original surfaces, cap faces use the part's base color, and the complete operation is undoable as one step. Each selected part can be exported separately as STL.
- Focused mesh, UI, print, project, viewer, and TripoSR UI checks passed 65/65. CI [47612847483](https://github.com/clawahmed-web/abshdy/actions/runs/47612847483) passed Node tests, backup/package verification, Android APK build, and offline-permission checks; OCR [47612847507](https://github.com/clawahmed-web/abshdy/actions/runs/47612847507) passed. Preview [preview-251dbd7d8286](https://github.com/clawahmed-web/abshdy/releases/tag/preview-251dbd7d8286) contains the APK, source ZIP, and SHA-256 sums.
- Limits: the source must be a supported closed mesh; the operation is capped at 12 parts and rejects cuts that cannot be made safely. No slicer import, physical print, browser/device review, or real TripoSR inference was performed.
- This is an inserted patch and does not change the original 120-item numbering. Next 3D work is robust solid union/subtraction/intersection, followed by slicer validation and an actual local image-to-mesh run when the model is available.

## Original PATCH-065 — TripoSR low-VRAM startup and inference time (CI and preview passed)

- The local TripoSR preflight now reads total CUDA VRAM. Below 4 GB it starts at chunk size 32; from 4 GB to under 6 GB it tries 64 then 32 before CPU fallback; unknown or 6 GB and above keeps the existing fallback order. This is a conservative starting rule, not a guarantee of available memory or success.
- Successful local reconstruction now returns the elapsed model-command time, including memory retries/fallback. The API sends it in a bounded response header and the Arabic/English 3D UI displays it; it is not saved to disk or attached to the image.
- Focused runner tests passed 6/6 and 3D UI tests 11/11 locally. The local API integration test was blocked by Windows loopback EACCES. Final CI [47608918556](https://github.com/clawahmed-web/abshdy/actions/runs/47608918556) passed syntax checks, Node (198/200; 2 skipped), backup/package checks, Android APK build and offline-permission check; OCR [47608918574](https://github.com/clawahmed-web/abshdy/actions/runs/47608918574) passed. Preview [preview-3f740169e3e5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3f740169e3e5) contains APK, source ZIP and SHA-256 sums.
- No TripoSR weights or target-device inference were run. Total VRAM is not peak model usage; repeated timing and peak-memory measurement remain open. The 4 GB path, slicer import, and physical printing are still unverified.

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

## Original PATCH-064 — explicit local model-fit advisory (CI and preview passed)

- The status API now reports whether its model-size ceiling comes from GPU VRAM or effective system RAM, the estimated byte budget, reserved headroom, and an explicit advisory flag. It chooses the largest installed model under that estimate; the estimate does not guarantee speed or exact GPU offload.
- The focused hardware helper suite passed 10/10 and syntax checks passed. The local status API test was blocked by Windows loopback EACCES. CI [47607164682](https://github.com/clawahmed-web/abshdy/actions/runs/47607164682) passed Node tests, backup verification, Android build, packaging, and preview publishing; OCR [47607164662](https://github.com/clawahmed-web/abshdy/actions/runs/47607164662) passed. Release [preview-0b3af6a1381e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0b3af6a1381e) contains APK, source ZIP, and SHA-256 sums. No local Ollama model or TripoSR inference was run.

## Original PATCH-063 — separate RAM and TripoSR VRAM guidance (CI and preview passed)

- Hardware profiles now distinguish general system memory from image-to-3D GPU readiness. A 4 GB adapter is explicitly below TripoSR's approximate 6 GB reference even when host RAM is 16 GB; meeting that reference still does not guarantee inference.
- The 3D photo note is bilingual and explains unknown VRAM, low VRAM, and constrained CPU fallback. The focused 3D/hardware suite passed 80/81; its sole local failure was a loopback API call blocked by Windows EACCES. Hardware/UI checks passed 18/18 and syntax checks passed. CI [47606237453](https://github.com/clawahmed-web/abshdy/actions/runs/47606237453), OCR [47606237490](https://github.com/clawahmed-web/abshdy/actions/runs/47606237490), and preview [preview-279ce44ca0db](https://github.com/clawahmed-web/abshdy/releases/tag/preview-279ce44ca0db) passed. No target RTX 3060 measurement or real TripoSR inference was run.

## Original PATCH-062 — verified NVIDIA VRAM reporting (CI and preview passed)


- Added a testable parser for `nvidia-smi` total memory. It converts MiB to GiB, reports the largest individual adapter without adding GPUs together, and returns unknown on missing, failed, or malformed probes.
- The local status API reports the VRAM source when detected, and the Arabic hardware pill labels the value. The separate TripoSR readiness path still reports PyTorch-detected GPU memory for its low-memory warning.
- Hardware parsing tests passed 7/7 and combined hardware/mesh/print checks passed 44/44; syntax checks passed. GitHub Actions [47604210290](https://github.com/clawahmed-web/abshdy/actions/runs/47604210290), OCR [47604210237](https://github.com/clawahmed-web/abshdy/actions/runs/47604210237), and preview [preview-0e67846708d5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0e67846708d5) passed. No target RTX 3060 probe or real inference was run.

## Original PATCH-061 — container-aware CPU and RAM detection (CI and preview passed)

- Hardware reporting now uses the current Linux cgroup v1/v2 memory and CPU limits when they constrain the host, including nested process cgroups. Windows and other hosts keep system RAM and visible CPU counts.
- The local status API reports host/effective RAM, CPU threads, source, and optional CPU quota; the existing recommendation uses effective RAM. The bilingual status pill shows CPU threads and marks container-limited RAM.
- Hardware/mesh/print checks passed 42/42 and syntax checks passed. CI [47603703176](https://github.com/clawahmed-web/abshdy/actions/runs/47603703176), OCR [47603703157](https://github.com/clawahmed-web/abshdy/actions/runs/47603703157), and preview [preview-634e91e42906](https://github.com/clawahmed-web/abshdy/releases/tag/preview-634e91e42906) passed. Cgroup fixtures are simulated; no target-device measurement or TripoSR inference was run.

## Original PATCH-060 — per-part 3D print inspection (CI and preview passed; slicer review remains)

- Added a selected-part print report: world-space X/Y/Z dimensions in millimeters, triangulated face count, closed-surface/winding validation, and approximate volume when valid.
- STL export is disabled for open or malformed selected geometry. The bilingual UI says this check does not replace slicer review of orientation, supports, printer, and material.
- Focused mesh/editor/print tests passed 37/37; app and report-module syntax checks passed. The local Node suite reported 134/187 passing and 53 failures, including Windows loopback EACCES and a dependent vision-benchmark assertion. npm is unavailable in this shell. GitHub Actions [47602543917](https://github.com/clawahmed-web/abshdy/actions/runs/47602543917) and OCR [47602543962](https://github.com/clawahmed-web/abshdy/actions/runs/47602543962) passed. Release [preview-466301e89f1a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-466301e89f1a) includes APK, source ZIP, and checksums. No slicer or physical print was tested.

## Original PATCH-059 — reliable local TripoSR setup on Windows (CI and preview passed)

- The setup helper now prefers Python 3.11 or 3.10 through the Windows `py` launcher, while retaining the existing Python 3.8+ fallback with a compatibility warning.
- After the owner installs GPU-enabled PyTorch in the isolated environment, setup installs the current `torchmcubes` build tools and builds that extension with `--no-build-isolation`, so it sees the same PyTorch/CUDA environment. It gives a clear Windows C++ Build Tools/Windows SDK error and warns that, without CUDA Toolkit 12+, surface extraction may use CPU even when PyTorch inference can use CUDA.
- Focused mesh/project/TripoSR UI checks passed 49/49, including 10 installer/readiness checks; `node --check web/app.js` passed and the PowerShell script parsed. GitHub Actions [47600723338](https://github.com/clawahmed-web/abshdy/actions/runs/47600723338) passed Node tests, backup verification, Android APK build/offline-permission checks, source packaging, and preview publishing; OCR [47600723415](https://github.com/clawahmed-web/abshdy/actions/runs/47600723415) passed. Release [preview-1000fe30a259](https://github.com/clawahmed-web/abshdy/releases/tag/preview-1000fe30a259) contains the APK, source ZIP, and SHA-256 sums. No package or model weights were installed and no inference was run.

## Original PATCH-058 — local 3D project save/load (CI and preview passed)

- Added a versioned JSON project file that keeps editable parts and geometry, names, transforms, materials, embedded texture bytes, selected part, and bounded undo/redo history. Older history is trimmed when necessary to fit safe mesh and 64 MiB file limits.
- Added explicit Web Studio save/open buttons. The loader validates the selected local file before prompting, replaces the current scene only after confirmation, clears temporary photo state, and restores undo/redo without uploading the project.
- Focused mesh/project/UI checks passed 48/48. `node --check web/app.js` and `node --check web/mesh-project.js` passed. The full local Node suite is blocked by Windows loopback `EACCES` in existing server integration tests. GitHub Actions [47599712418](https://github.com/clawahmed-web/abshdy/actions/runs/47599712418) passed Node tests, Android APK build and offline-permission checks, and preview packaging; OCR [47599712404](https://github.com/clawahmed-web/abshdy/actions/runs/47599712404) passed. Release [preview-f4e287dd29df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-f4e287dd29df) includes the APK, source ZIP, and checksums. No browser, TripoSR inference, slicer, or print was tested.

## Inserted PATCH-057-C — local TripoSR setup and low-memory inference (CI and preview passed)

- Added an opt-in Windows setup script that asks before downloading the official TripoSR source and model to local AppData, creates an isolated Python environment, installs upstream requirements, and prints or saves the local paths. GPU-enabled PyTorch must be installed first through the official selector.
- The readiness check now confirms Pillow/PyTorch imports and the TripoSR command-line imports, and reports only safe dependency labels plus GPU availability/VRAM. GPU OOM retries reduce extraction chunks through 256/128/64/32 before CPU fallback.
- Focused mesh/UI + TripoSR verification passed 49/49, including a mocked Python/CLI readiness probe; six JavaScript syntax checks and PowerShell parsing passed. The local API integration check is blocked by Windows loopback `EACCES`; no real TripoSR model or image inference ran. GitHub Actions [47598242709](https://github.com/clawahmed-web/abshdy/actions/runs/47598242709) and OCR [47598242711](https://github.com/clawahmed-web/abshdy/actions/runs/47598242711) passed.

## Inserted PATCH-057-B — per-part colors and OBJ/MTL export (CI and preview passed)

- Added an undoable color picker for the selected scene part. Each change updates that part's flat base color while preserving its geometry, other material properties, and alpha.
- Added paired OBJ+MTL downloads with a distinct material per part, exporting its flat base color and opacity. The selected-part STL still undergoes closed-mesh validation; the UI explains that STL does not carry color and embedded texture images are not exported.
- Focused mesh/UI checks passed 41/41 and four JavaScript syntax checks passed. GitHub Actions [run 47596481716](https://github.com/clawahmed-web/abshdy/actions/runs/47596481716) passed Node tests, backup verification, Android build, APK offline-permission verification, and source packaging; OCR [run 47596481735](https://github.com/clawahmed-web/abshdy/actions/runs/47596481735) passed. Release [preview-0ce7736e958f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0ce7736e958f) includes the APK, source ZIP, and SHA-256 sums. No external viewer, slicer, or real TripoSR inference was run.

## Inserted PATCH-057-A — split closed meshes for printing (CI and preview passed)

- Added a local X/Y/Z plane cut that turns one selected closed part into two separately editable parts with triangulated caps. The optional separation gap is applied in world millimeters, and each selected part can be exported as its own STL after closed-mesh validation.
- Added safe offset selection, visible local-axis bounds, and localized error reporting for unsupported meshes. Simple closed cross-sections are supported; hollow/nested contours, overlapping boundaries, vertices on the plane, non-planar or concave polygon faces, and overly complex cuts are rejected.
- Focused mesh and 3D UI checks passed 38/38; syntax checks passed for `web/app.js`, `web/mesh-editor.js`, and both changed test files. Full CI [run 47594019993](https://github.com/clawahmed-web/abshdy/actions/runs/47594019993) passed with 165/167 Node tests passing, 2 skipped, Android APK build and offline-permission check passing, and the source package created. OCR run [47594019932](https://github.com/clawahmed-web/abshdy/actions/runs/47594019932) passed. Release [preview-e9370ee93fda](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e9370ee93fda) contains the APK, full source ZIP, and SHA-256 checksums. The first upload missed the new panel markup and stylesheet; CI caught it and the follow-up commit added both files before this successful run. TripoSR inference, browser/touch review, slicer import, and printing remain unverified.

## Original PATCH-057 — direct object selection and movement (CI and release passed)

- Added depth-aware selection of a visible model part in the 3D preview and a drag-to-move mode. Dragging moves the selected part in the view plane with camera rotation compensation; existing X/Y/Z, rotation, and scale controls remain available for exact positioning.
- Movement is bounded by the editor's millimeter limits and records one undo snapshot per drag. Focused geometry and UI checks passed 34/34; GitHub Actions [run 47591611639](https://github.com/clawahmed-web/abshdy/actions/runs/47591611639) and OCR run [47591611619](https://github.com/clawahmed-web/abshdy/actions/runs/47591611619) passed. Release [preview-24e2c7a8d3df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-24e2c7a8d3df) includes the APK, source ZIP, and checksums. Browser/touch review remains open.
- Inserted PATCH-057-A adds plane-based splitting and PATCH-057-B adds flat per-part color and OBJ/MTL export before original PATCH-058 resumes. The original numbering is unchanged.

## Inserted PATCH-056-A — local 3D readiness and image flow (CI and release passed)

- Added a TripoSR readiness API that returns only missing setting/file names. Photo upload now checks readiness, starts full local reconstruction when available, and leaves the 2.5D brightness relief as an explicit separate option.
- Expanded the 3D Studio canvas and size calculation to use its actual rendered height. Chat now distinguishes Ollama offline from Ollama running without a model, shows the local `ollama pull qwen2.5:3b` setup command, and blocks sending until a model is selected.
- Node syntax checks passed. Readiness helper tests passed 2/2 and UI checks passed 5/5. The local API integration test was blocked by loopback `EACCES`; the same API test passed in CI. GitHub Actions [run 47590527271](https://github.com/clawahmed-web/abshdy/actions/runs/47590527271) passed the full Node suite, backup verification, Android build, offline-permission check, and preview release; OCR run [47590527287](https://github.com/clawahmed-web/abshdy/actions/runs/47590527287) passed. Release [preview-8eb37e5bb731](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8eb37e5bb731) has the source ZIP, APK, and checksums. No real TripoSR inference or slicer review has been performed.

## Original PATCH-056 — OBJ/MTL and GLB material import (focused tests pass; CI pending)

- Added browser-local import for one GLB, or one OBJ plus an optional MTL. GLB scene transforms are applied and meter coordinates become millimeters; import is capped at 24 MiB, 64 parts, 250,000 vertices, and 250,000 triangles.
- Kept each GLB primitive and each OBJ material group as a separately editable part. GLB base colors appear in WebGL and Canvas previews; OBJ MTL diffuse colors, opacity, metallic, and roughness values are retained. Embedded GLB base-color image bytes are kept with the material, but images are not mapped in the preview; material images in MTL are not imported.
- Added generated GLB geometry/material fixtures and malformed header, external-buffer, accessor-range, alpha, primitive-mode, OBJ/MTL, editor-color, and UI-wiring checks. Focused mesh/import tests passed 39/39; `node --check web/app.js` and `node --check web/glb-mesh.js` passed.
- The full local suite could not provide a pass in this managed Windows session: loopback server tests were denied with `EACCES`. Full GitHub CI is pending. Real user-model review, texture rendering, alpha/PBR preview, and slicer validation remain open.

## Inserted PATCH-055-A — passwordless owner setup form (CI and release passed)

- Removed HTML-level password validation during first-owner setup. The UI applies password validation only for an existing-account sign-in, and setup sends no password.
- Preserved the existing loopback-only, single-use setup, random hashed credential, and one-time recovery-code flow. The API remains compatible with valid passwords from older clients.
- Focused UI/owner tests passed 3/3 and the full Node suite passed 143/143. GitHub Actions [run 47581574298](https://github.com/clawahmed-web/abshdy/actions/runs/47581574298) passed Node, backup, Android build/tests, offline-permission, and release jobs; OCR run [47581574286](https://github.com/clawahmed-web/abshdy/actions/runs/47581574286) passed. Release [preview-ff49c08853b5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ff49c08853b5) contains the full source ZIP, APK, and checksums.

## Original PATCH-055 — OBJ axes and millimeter export (CI and release passed; external viewer pending)

- OBJ output now labels its vertex unit as millimeters; the Web Studio gives the same hint in Arabic and English.
- An independent test reader validates asymmetric X/Y/Z dimensions, world position, named-object boundaries, one-based OBJ face references, and round-trip face topology across two transformed parts.
- Focused OBJ/mesh tests passed 27/27 and the full Node suite passed 143/143. Syntax and CRLF-aware whitespace checks passed. GitHub Actions [run 47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) passed Node, backup, Android, offline-permission, and release jobs; OCR [run 47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) passed. Release [preview-bcaa5f686a4f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bcaa5f686a4f) contains the full source ZIP, APK, and checksums. No standalone OBJ viewer was found; external import remains open.

## Inserted PATCH-054-B — temporary passwordless owner setup (CI and release passed)

- Owner setup can omit the password. The endpoint remains restricted to loopback and the first account only; normal password login is still required afterward.
- A random credential is hashed privately, and the one-time recovery code lets the owner set a password for later sign-ins. The bilingual setup form hides the password field and explains the recovery step.
- Full Node suite passed 142/142; focused integration passed 1/1; syntax and CRLF-aware whitespace checks passed. GitHub Actions [run 47576978216](https://github.com/clawahmed-web/abshdy/actions/runs/47576978216) passed Node, backup, Android tests/build, offline-permission check, and release publishing; OCR run [47576978191](https://github.com/clawahmed-web/abshdy/actions/runs/47576978191) passed. Release [preview-028db002f065](https://github.com/clawahmed-web/abshdy/releases/tag/preview-028db002f065) contains the full source ZIP, APK, and checksums.

## Inserted PATCH-054-A — fix permanent preview asset packaging (verified)

- Corrects the APK/source artifact extraction directories and renames `app-debug.apk` to the stable release asset filename. Adds regression checks for the workflow paths.
- Original PATCH-054 run 47574526994 passed Node, backup, and Android APK checks; its release step exposed the wrong APK path. After correction, Node suite passed 141/141 and GitHub Actions [run 47575057102](https://github.com/clawahmed-web/abshdy/actions/runs/47575057102) passed Node, backup, Android build/offline checks, and release publication. Latest assets: [APK](https://github.com/clawahmed-web/abshdy/releases/latest/download/Abshdy-Android-preview.apk), [full source ZIP](https://github.com/clawahmed-web/abshdy/releases/latest/download/Abshdy-V120-source.zip), [checksums](https://github.com/clawahmed-web/abshdy/releases/latest/download/SHA256SUMS.txt).

## Original PATCH-054 — touch/keyboard 3D view and permanent downloads (tests, Android build, and release passed)

- Added one-finger viewport orbit, two-finger pinch zoom, mouse-wheel zoom, a 50–200% accessible preview slider, arrow-key rotation, `+`/`-` zoom, and Home/reset view. Preview zoom is camera-only; mesh geometry and exports are unchanged.
- Clarified the owner setup form's 12-character password minimum and added a show/hide control; authentication remains required.
- The `develop` workflow now packages the complete Web/Android source and, after all checks and the offline APK build pass, publishes the source ZIP, Android APK, and checksums to a permanent latest GitHub Release.
- Full Node suite passed 141/141; JavaScript syntax and CRLF-aware whitespace checks passed. Android tests/build and permanent release CI passed in run 47575057102. Physical phone/browser review remains open.

## Original PATCH-053 — editable Cylinder dimensions and caps (local tests and CI passed)

- Increased Cylinder radial segments to 48 and added X/Z diameters plus Y height controls in millimeters. The controls modify the actual mesh while preserving both polygon caps, side topology, scaling, export geometry, and undo support.
- Focused mesh editor/viewer tests passed 26/26 and the full Node suite passed 140/140 on Node 24.22.3; `node --check web/app.js` and CRLF-aware whitespace checks passed. CI will be recorded after publication.
- Browser/touch review, slicer validation, and real TripoSR output remain open.

## Original PATCH-052 — editable Sphere geometry (local tests and CI passed)

- Increased the default Sphere surface density to 482 vertices and 960 triangles; added X/Y/Z millimeter diameter controls that edit the mesh into a sphere or ellipsoid while preserving a closed surface and affecting exports.
- Focused mesh editor/viewer tests passed 24/24 and the full Node suite passed 138/138 on Node 24.22.3; `node --check web/app.js` and CRLF-aware whitespace checks passed. GitHub Actions [run 47554811963](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check; artifact [15947905210](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963/artifacts/15947905210) expires 2026-12-12. OCR workflow [47554812024](https://github.com/clawahmed-web/abshdy/actions/runs/47554812024) passed.
- Browser/touch review and real TripoSR output remain open; no claim is made that primitive editing repairs a generated mesh.

## Original PATCH-051 — editable Box dimensions (local tests and CI passed)

- Added X/Y/Z millimeter dimension inputs for Box primitives. The edit changes mesh vertices, preserves local center, transforms, and topology, updates exports, and is undoable. Non-Box objects do not show these controls.
- Mesh editor/viewer tests passed 22/22 and the full Node suite passed 136/136 on Node 24.22.3; `node --check web/app.js` and CRLF-aware whitespace checks passed. GitHub Actions [run 47553839792](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check; artifact [15947052019](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792/artifacts/15947052019) expires 2026-12-12. OCR verification [run 47553839809](https://github.com/clawahmed-web/abshdy/actions/runs/47553839809) also succeeded.
- Browser/touch review and testing the current TripoSR image result remain open; this patch does not claim to repair generated meshes.

## Original PATCH-050 — media privacy and local inference security (partial)

- Removed the external-provider settings UI and blocked provider activation in the API. Startup migration clears legacy encrypted provider settings. A shared URL validator protects the Node server, legacy Python preview, worker, and verification scripts; Ollama accepts only HTTP loopback URLs and refuses redirects.
- Limited concurrent request-body reads to two and added a 30-second absolute receive timeout; excess uploads get HTTP 429. Existing per-request size limit remains 28 MiB.
- Six focused Node tests and two Python unit tests passed for local-only URL checks, remote-inference rejection, legacy-setting erasure, concurrent-body limits/timeouts, and redirect blocking. Full Node suite passed 134/134 on Node 24.22.3; JavaScript syntax and CRLF-aware whitespace checks passed.
- GitHub Actions [run 47552137629](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629) passed Node tests, backup verification, Android debug APK build, and the APK no-Internet-permission check. APK artifact [15945794421](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629/artifacts/15945794421) expires 2026-12-12. OCR verification [run 47552137613](https://github.com/clawahmed-web/abshdy/actions/runs/47552137613) also succeeded.
- Remaining security findings include reverse-proxy setup exposure, unbounded aggregate library storage, plaintext local data at rest, body parsing before authentication, and incomplete image decoder/pixel limits. Browser review remains pending while the owner tests 3D.

## Original PATCH-049 — accessible image preview and progress (partial)

- Added a local chat image thumbnail with dynamic descriptive alt text and a keyboard-operable removal button. Selection uses a temporary object URL that is revoked when the image is cleared or sent. The 3D source preview now has descriptive alt text and announces image preparation status.
- Added an accessible live status and progress indicator for image reading and local OCR/model processing. File-reading progress is reported in 25-point steps; network/model processing remains indeterminate.
- UI wiring tests and the complete Node suite passed 130/130; JavaScript syntax and CRLF-aware whitespace checks passed. Browser visual, keyboard, and screen-reader review is pending while the owner is testing the local 3D page.

## Original PATCH-048 — batch image and local PDF OCR (CI passed; synthetic PDF only)

- Added a bilingual batch OCR picker for up to 10 images/files, with a combined cap of 10 image or PDF pages and 20 MiB per file. Files are sent one at a time, progress is exposed through an accessible live status, and extracted text is added to the prompt for review.
- Added authenticated local PDF page extraction using Poppler `pdfinfo` and `pdftoppm`, rendering and OCRing one page at a time with a 2,048-pixel edge cap. Staged PDFs and page images are removed on success or failure; OCR output is not persisted automatically.
- Local PDF tests passed 4/4 with real Poppler rendering and a controlled OCR process; the complete Node suite passed 130/130. Syntax and CRLF-aware whitespace checks passed. OCR CI [run 47545572078](https://github.com/clawahmed-web/abshdy/actions/runs/47545572078) passed with Tesseract 5.5.0 on two synthetic pages, returning the expected text from both. Preview CI [run 47545572094](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094) passed Node, backup, APK build, and no-Internet-permission checks; artifact [15943740386](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094/artifacts/15943740386) expires 2026-12-12. Synthetic pages verify the pipeline only, not general OCR accuracy; Tesseract is not installed locally.

## Original PATCH-046 — bilingual printed OCR evaluation (partial)

- Made the four-sample printed Arabic/English OCR benchmark report per-image CER/WER, exact match, coverage, and latency, with separate printed and low-resolution summaries. Only high-quality printed samples use the 30% CER gate; low-resolution results remain visible without an accuracy claim.
- Added a Windows-native GDI+ renderer so the benchmark runs without Python/Pillow on the owner's Windows PC, and added `npm run verify:ocr`. GitHub Actions now runs real local Tesseract on `develop` using synthetic images only.
- The focused OCR benchmark tests passed 5/5, including four distinct PNGs generated on Windows and a visual RTL inspection. Full Node suite passed 125/125; JavaScript syntax and CRLF-aware whitespace checks passed. GitHub Actions [run 47541853578](https://github.com/clawahmed-web/abshdy/actions/runs/47541853578) ran Tesseract 5.5.0: all four synthetic fixtures were exact matches, CER/WER 0, coverage 100%, and mean latency 152 ms. These samples do not establish general accuracy.
- Preview CI [run 47541853647](https://github.com/clawahmed-web/abshdy/actions/runs/47541853647) also passed Node, backup, Android build, and no-Internet-permission checks; APK artifact [15941776820](https://github.com/clawahmed-web/abshdy/actions/runs/47541853647/artifacts/15941776820) expires 2026-12-12.

## Original PATCH-047 — explicit image retention and deletion

- The library now explains that chat/OCR/3D images are temporary unless the user explicitly saves a copy to the local library. The delete control removes the library's active stored file and its metadata.
- An image-specific integration test verifies explicit upload, exact local bytes, a metadata-only store record, successful download, active file removal, metadata removal, and a 404 after deletion. Focused UI/storage tests passed 2/2; the full Node suite passed 126/126. CI run [47542792925](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925) passed Node, backup verification, Android debug build, and the APK no-Internet-permission check; artifact [15942191953](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925/artifacts/15942191953) expires 2026-12-12. OCR workflow [47542792912](https://github.com/clawahmed-web/abshdy/actions/runs/47542792912) passed as well.

## Original PATCH-045 — harden optional Tesseract OCR (partial)

- Kept the 30-second production timeout and made the internal server option overridable for fast timeout tests. Added integration checks for nonzero exit, missing Arabic language data, timeout, output overflow, and missing executable; each verifies temporary image cleanup, and process diagnostics are not returned to the user.
- The OCR endpoint tests passed 3/3; the full Node suite passed 123/123. JavaScript syntax and CRLF-aware whitespace checks passed.
- No Tesseract executable or Arabic/English language pack is installed here, so real-engine OCR quality and throughput remain unverified. Original PATCH-046 follows.
- GitHub Actions [run 47539867446](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446) passed Node, backup verification, Android build, and APK no-Internet-permission checks. APK artifact [15940787589](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446/artifacts/15940787589) expires 2026-12-12.

## Inserted PATCH-042-A — raise chat/OCR image uploads to 20 MiB

- Raised chat, streaming chat, and OCR image limits from 8 MiB to 20 MiB, matching existing 3D reconstruction. Library file uploads remain 8 MiB.
- Updated the bilingual picker hint and the 20 MiB/+1 byte endpoint boundary checks. Full Node suite passed 116/116; decoder-level validation remains open.
- GitHub Actions [run 47535555408](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408) passed Node, backup, Android APK, and no-Internet-permission checks; artifact [15939317333](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408/artifacts/15939317333) is available until 2026-12-12.

## Original PATCH-043 — verify local vision image forwarding (partial)

- Added regression coverage for image forwarding through normal and streamed Ollama chat, vision instructions, and exclusion of image bytes from saved conversation data. The fixture targets a local protocol stub; it does not measure vision quality.
- Targeted integration test passed 1/1; full Node suite passed 117/117; syntax and whitespace checks passed. No Ollama CLI/model is installed in the current test environment, so real inference and known-image evaluation remain open.
- GitHub Actions [run 47537122882](https://github.com/clawahmed-web/abshdy/actions/runs/47537122882) passed Node, backup, Android APK, and no-Internet-permission checks; artifact [15939134361](https://github.com/clawahmed-web/abshdy/actions/runs/47537122882/artifacts/15939134361) is available until 2026-12-12.

## Original PATCH-044 — local known-image benchmark (partial)

- Added three in-memory PNG fixtures with verified CRCs and pixel content, Arabic/English questions, expected phrases, and local Ollama scoring for accuracy, coverage, and mean latency. Reports omit model answers and image bytes; external endpoints are rejected.
- Fixture unit/integration tests passed 4/4; full Node suite passed 121/121; syntax and whitespace checks passed. The test endpoint is a loopback mock; a real vision-model run remains open.

## Original PATCH-042 — verify image upload boundaries

- Verified exact 8 MiB chat/stream/OCR and 20 MiB 3D boundaries. Invalid or oversized images are rejected before inference/OCR and are not persisted; library file uploads remain 8 MiB.
- Full Node suite passed 116/116. PATCH-042-A follows the owner's request to raise chat/OCR image uploads to 20 MiB.

## Original PATCH-041 — shared image payload validation (partial)

- Extracted MIME, standard base64, JPEG/PNG/WebP signature, and caller-supplied byte-limit checks into a shared module used by chat, streaming chat, OCR, and 3D reconstruction. Chat/OCR remain 8 MiB and 3D remains 20 MiB.
- Image validator tests passed 6/6; full Node suite passed 116/116; syntax and whitespace checks passed. Pixel decoding and broader corruption cases remain open.
- GitHub Actions [run 47533312519](https://github.com/clawahmed-web/abshdy/actions/runs/47533312519) passed Node, backup, Android build, and APK no-Internet-permission checks.

## Original PATCH-040 — local SQL approval and cancellation ledger (partial)

- Added owner-only, encrypted SQL requests with an explicit second approval, digest matching, required reasons, cancellation, owner-visible state, and secret-free audit summaries. The UI and API always state that approval is recorded but SQL is not executed.
- Full Node suite passed 110/110, including the request lifecycle and encrypted storage checks; syntax and whitespace checks passed. No database driver or live execution was added.

## Original PATCH-039 — local plan and database-error guidance (partial)

- Added bounded local interpretation of common PostgreSQL/MySQL/SQLite plan markers and common constraint, schema, lock, authentication, and connection errors. Unknown formats stay unclassified; pasted text is never echoed, sent, or executed.
- Fixed the missing browser-served SQL review module, and added local plan/error forms with Arabic/English guidance. HTTP integration checks cover the static module paths and confirm the handlers do not call the API.
- Focused SQL/diagnostics tests passed 18/18; full Node suite passed 109/109; syntax checks passed. Actual database plans, schema validation, and visual browser QA remain open.
- GitHub Actions [run 47531497103](https://github.com/clawahmed-web/abshdy/actions/runs/47531497103) passed after retry, including Node, backup, Android build, and APK no-Internet-permission verification. Its first Android attempt hit Maven Central HTTP 429; artifact 15938206595 was produced on retry.

## Original PATCH-038 — local read-only database profiles (partial)

- Added owner-only PostgreSQL/MySQL profiles restricted to `127.0.0.1` or `::1`; rejects write mode, encrypts credentials with the existing local AES-256-GCM key, and excludes secrets from responses and audit events.
- Added Arabic/English create/list/delete settings UI. It clearly says no database connection or SQL execution exists yet and asks the owner to use an account already granted read-only permissions.
- Full Node suite passed 101/101; syntax and whitespace checks passed. GitHub Actions [run 47530445051](https://github.com/clawahmed-web/abshdy/actions/runs/47530445051) succeeded for the corrected commit. No live database, grant verification, or browser UI check was performed.

## Original PATCH-037 — local SQL review and EXPLAIN templates (partial)

- Added a separate DBA-mode panel that screens one direct SELECT and builds PostgreSQL/MySQL/SQLite EXPLAIN templates without calling an API or connecting to a database.
- Rejects write/DDL keywords, SELECT INTO, locking reads, multiple statements, unsupported dialects, malformed quote/comment input, and oversized SQL. Output is rendered as text.
- SQL tests passed 10/10 and full Node suite passed 96/96; dialect-specific server validation and real plan output remain unavailable without a database connection.

## Original PATCH-036 — prepare live Docker isolation checks (partial)

- Added an opt-in local harness for network, host-file, read-only filesystem, memory, timeout, and timed-out container cleanup probes. It never pulls Docker images.
- Added validated unique container names and force-removal on timeout/output overflow.
- Full Node suite passed 86/86; syntax, JSON, and whitespace checks passed. The live harness stopped with a clear message because Docker is not installed in this shell.

## Original PATCH-035 — verify the Python Docker plan (partial)

- Strengthened regression coverage for the Python container command, interpreter isolation flags, one-argument source passing, and resource/timeout limits.
- Full Node suite passed 83/83; syntax and whitespace checks passed.
- Docker is unavailable in this shell, so no actual Python container execution or isolation test was possible.

## Original PATCH-034 — verify the JavaScript Docker plan (partial)

- Refactored the JavaScript/Python Docker argument construction into a shared plan that is directly testable. Added checks for offline/read-only/non-root/resource-limited execution and stdin-based JavaScript source delivery.
- Full Node suite passed 83/83; V1 restore drill passed (6 files / 11,774 bytes); syntax and whitespace checks passed.
- Docker is not installed in the current shell, so actual execution and enforcement remain unverified.

## Original PATCH-033 — separate writing from execution (partial)

- The sandbox UI now distinguishes writing/generating code from running it, previews the exact source in the editor, asks for confirmation per run, and identifies results as local Docker output with exit status/stdout/stderr.
- Added Arabic/English safety and provenance labels. Syntax checks and all 80 Node tests passed; static UI assertions confirm consent comes before the execute request.
- Docker is unavailable in this shell, so actual execution, timeout, and browser result rendering remain unverified.

## Original PATCH-032 — database guidance without assumed connectivity (partial)

- Added a separate DBA/SQL chat mode that assumes no live connection, asks for dialect/schema, favors read-only inspection, and labels all unexecuted SQL. Production changes call for previews plus backup/rollback review.
- Eight prompt regression checks and the UI-to-model DBA integration check passed; syntax checks passed; full Node suite passed 80/80 using direct `node --test` because npm is absent in this shell.
- SQL correctness and real local-model answers for backup/migration cases remain unverified; no database driver or connection was added.

## Original PATCH-031 — clearer multilingual coding assistance (partial)

- Code mode now requires language matching, explicit assumptions and explanations, truthful execution claims, careful SQL/production-write guidance, and secret placeholders. Chat and vision prompts were left unchanged.
- Added five prompt regression tests. Syntax checks passed and the full Node suite passed 77/77 using direct `node --test`; `npm` was unavailable in this shell, so the npm wrapper itself was not run.
- Real Arabic/English answer quality against the local Ollama model remains unverified. This is a prompt improvement, not code execution or database connectivity.

## Original PATCH-030 — security review and threat model (partial)

- Recorded assets, trust boundaries, verified controls, deployment assumptions, and five actionable findings in `patches/PATCH-030.md`.
- Review found a deployment-dependent first-owner setup exposure behind a local reverse proxy, configurable external inference paths despite the local-only policy, unauthenticated request-body memory pressure, unbounded per-user library storage, and plaintext local conversation/library data.
- The review is a manual source review, not an independent human penetration test. PATCH-030 remains partial until an independent review and finding remediation/acceptance. User's in-progress 3D browser test was left untouched.
- The checked `develop` head was `0ce416ac56c897ee7e890e8181fa0b81589b7ab4`; GitHub Actions [run 47520383122](https://github.com/clawahmed-web/abshdy/actions/runs/47520383122) passed the Node, backup, Android build/unit, and APK permission checks (72/72 Node tests).

## Inserted PATCH-029-A — editable surface-region extrusion

- Added an actual mesh operation to raise a drag-selected face region by a user-set distance in world millimeters, with boundary walls and a raised cap. This changes the mesh geometry rather than scaling the whole part.
- The web editor keeps part add/remove/placement, vertex edits, surface sculpting, region deletion, and undo/redo. STL remains subject to whole-mesh validation.
- Verification: focused mesh tests 17/17, full Node suite 72/72, syntax checks, and backup restore passed. A disposable local browser smoke test extruded two selected box triangles by 5 mm and confirmed the resulting solid remained closed. GitHub Actions [run 47520070577](https://github.com/clawahmed-web/abshdy/actions/runs/47520070577) passed Node, backup, Android, and APK permission checks.
- General boolean operations, automatic hole repair, semantic splitting, Android mesh editing, and actual slicing/printing remain open. This insertion does not change the original patch sequence.

## Original PATCH-029 — ignore local secrets and model/build artifacts

- Expanded `.gitignore` for credential files, local model weights, databases, and generated logs.
- Excluded the whole local `models/` folder and database files from release ZIPs; added regression coverage for Git ignore matching and package filtering.
- Scanned 174 locally reachable commits for common high-confidence credential signatures; no matching paths were reported. This is a known-pattern scan, not proof against every possible secret.
- Local suite passed 69/69; syntax and V1 restore checks passed. GitHub Actions [run 47517914651](https://github.com/clawahmed-web/abshdy/actions/runs/47517914651) passed Node, backup, Android build/unit, and APK permission checks.

## Original PATCH-028 — owner audit history for rules, files, accounts, and settings

## Original PATCH-028 — owner audit history for rules, files, accounts, and settings

- Added owner-only paginated audit history and JSON export, retaining the latest 1,000 events.
- Records rule/file create, update, and delete; member creation/enable/disable/recovery-code rotation; and safe settings categories. Entries omit rule text, filenames/file bytes, passwords, recovery codes, and provider keys.
- Local Node tests passed 68/68; JavaScript syntax checks passed; the V1 restore drill restored 6 files / 11,774 bytes and removed its temporary output. GitHub Actions [run 47517371652](https://github.com/clawahmed-web/abshdy/actions/runs/47517371652) passed Node, backup, Android build/unit, and APK permission checks.
- Next original patch: PATCH-029. The user's priority remains geometry-level 3D editing; repair/fill, segmentation, and boolean shape operations are still open.

## Inserted PATCH-027-A — select and remove a mesh surface area

- Added drag selection of visible mesh triangles with a clear action, visible selection overlay, count, and one-step area deletion in the web 3D studio.
- Focused mesh suite passed 14/14; full Node suite passed 67/67, syntax checks passed, the V1 restore drill verified 6 files / 11,774 bytes, and browser select/delete/undo was verified.
- Fixed the hidden SVG overlay so selected triangles visibly highlight. Deleted regions leave openings and continue to block STL export until repaired. GitHub Actions [run 47515819448](https://github.com/clawahmed-web/abshdy/actions/runs/47515819448) passed; no real TripoSR model or Android 3D editor is included.

## Inserted PATCH-025-C — whole-surface mesh editing

- Added adjustable mesh refinement, visible-face picking, raise/lower/smooth brushes, selected-triangle removal, brush cursor feedback, and undo/redo in the web 3D studio.
- Focused mesh tests passed 12/12 and the full Node suite passed 65/65. GitHub Actions [run 47508930980](https://github.com/clawahmed-web/abshdy/actions/runs/47508930980) passed Node, backup, Android build/unit, and APK permission checks. Browser review stopped at local owner setup before credentials were entered.

## Original PATCH-027 — password change and recovery

- Added authenticated password change with current-password validation, all-session revocation and current-session rotation. Recovery codes are random one-time local secrets; only hashes are stored.
- Added generic account-recovery responses, member code issuance, self-service code rotation, and Arabic/English UI. No email or cloud identity service is involved.
- Full Node suite passed 61/61; syntax, whitespace, and backup restore checks passed. GitHub Actions [run 47505350062](https://github.com/clawahmed-web/abshdy/actions/runs/47505350062) passed Node, backup, Android build/unit, and APK permission checks; browser QA remains open.

## Original PATCH-026 — multi-user accounts and role access

- Added named username login, owner-created member accounts, role-safe public user data, enable/disable controls with active-session revocation, and owner-only administration/sandbox access.
- Added cross-account checks for private conversations, projects, rules, login, session revocation, and password-hash-only persistence. Local Node tests passed 60/60 and [GitHub Actions run 47503370615](https://github.com/clawahmed-web/abshdy/actions/runs/47503370615) passed Node, backup, Android build/unit, and no-Internet-permission checks.

## Inserted PATCH-025-B — direct mesh point editing

- Added web mesh edit mode with click-and-drag vertex reshaping and direct XYZ vertex fields. Geometry changes flow through OBJ export; part add/remove controls remain.
- Focused mesh tests passed 8/8; the full 60/60 Node suite, restore drill, syntax checks, and whitespace checks passed. GitHub Actions [run 47503370615](https://github.com/clawahmed-web/abshdy/actions/runs/47503370615) also passed Node, backup, Android build/unit, and APK permission checks; browser QA remains open.
- Face/topology editing, sculpt brushes, mesh segmentation, boolean modeling, depth-aware picking, and undo remain open. No real local TripoSR run is configured.

## Inserted PATCH-025-A — editable 3D scene workflow

- Added an editable multi-part scene with box/sphere/cylinder creation, OBJ import, per-part rename/duplicate/delete, XYZ position and rotation, non-uniform scale, and whole-scene OBJ/STL export. TripoSR results append as scene objects; clearing the source photo preserves the scene.
- Local verification passed 56/56 Node tests, five JavaScript syntax checks, the backup restore drill (6 files / 11,774 bytes), and whitespace checks. [GitHub Actions run 47499809214](https://github.com/clawahmed-web/abshdy/actions/runs/47499809214) passed Node, backup, Android build/unit tests, and no-Internet-permission checks. Live browser/model testing remains open.
- This milestone edits parts as objects; vertex sculpting, AI-mesh segmentation, boolean operations, and direct mouse gizmos remain future work. The TripoSR model is not configured here.

## Original PATCH-025 — server-side session expiry and throttle-window verification

- Setup and login sessions now expire on the server after eight hours, matching the cookie. A deterministic clock regression checks expiration, no resurrection, per-address lockout, Retry-After, and throttle reset.
- Local Node tests passed 51/51; syntax checks passed; the restore drill verified 6 files / 11,774 bytes. GitHub Actions [run 47496410224](https://github.com/clawahmed-web/abshdy/actions/runs/47496410224) passed Android build/tests and the no-Internet-permission check.

## Original PATCH-024 — same-origin writes and security headers

- JSON/API responses now carry X-Frame-Options and Referrer-Policy; static responses add X-Frame-Options alongside the existing CSP. Tests cover same-origin writes, null origins, foreign hosts, protocol mismatches, and the expected headers.
- Local Node tests passed 50/50, syntax checks passed, and the restore drill verified 6 files / 11,774 bytes. [GitHub Actions run 47494709009](https://github.com/clawahmed-web/abshdy/actions/runs/47494709009) passed Android and Node checks.
- Android artifact [15921699865](https://github.com/clawahmed-web/abshdy/actions/runs/47494709009/artifacts/15921699865) expires 2026-12-12; SHA-256 `4fb7329e4a03054b9cfc7cacfa8cdd298a8e81ef74bce0fc288f1ae282c495f6`.

## Original PATCH-023 — session-cookie security regression coverage

- Setup/login/logout cookie checks now cover Path, HttpOnly, SameSite, lifetime, Domain omission, and HTTPS-only `Secure` behavior behind the trusted proxy; logout must invalidate the session.
- Local Node tests passed 50/50, JavaScript syntax checks passed, and the restore drill verified 6 files / 11,774 bytes. [GitHub Actions run 47493936075](https://github.com/clawahmed-web/abshdy/actions/runs/47493936075) passed the 50/50 Node suite, backup restore, Android unit/build and no-Internet-permission checks.
- Android package artifact [15921409010](https://github.com/clawahmed-web/abshdy/actions/runs/47493936075/artifacts/15921409010) expires 2026-12-12; SHA-256 `adbecdb9d71d565cfa5b6b68eb1e698e33317ad661fc137d2a12b98cda06525b`.

## Original PATCH-022 — Scrypt password-storage regression coverage

- Added persisted-store assertions for the 16-byte salt and 64-byte Scrypt digest, correct and wrong password derivation, no plaintext storage, and successful/failed login responses.
- Local Node suite passed 49/49; syntax checks and the V1 restore drill passed (6 files / 11,774 bytes). [GitHub Actions run 47492227731](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731) passed Node, backup, Android build and no-Internet-permission checks.

## Inserted PATCH-022-C — solid relief preview and 20 MiB upload repair

- Replaced the private browser preview's edge-only wireframe with filled, shaded faces and increased its image limit to 20 MiB. Chat/OCR remain at 8 MiB.
- The browser continues to process photos locally; the separate static preview remains a 2.5D relief, not the TripoSR full-object reconstruction.
- Private deployment succeeded at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site), preserving owner-only access.
- A mocked browser smoke check accepted exactly 20 MiB, rejected +1 byte before decode, and observed 12,540 filled faces. JavaScript syntax and whitespace checks passed. Owner live review remains open.
## Inserted PATCH-022-B — local single-image 3D reconstruction

- Added a local-only TripoSR API route with a 20 MiB 3D image cap (chat/OCR remain 8 MiB), optional local source/model configuration, offline model flags, dimension checks and CPU fallback.
- Added safe OBJ parsing, millimeter normalization, depth-tested solid triangle rendering with a filled Canvas fallback, rotation/scaling controls, OBJ export, and STL export only when the closed/outward validator passes.
- Regression coverage for the authenticated route, OBJ parsing, solid triangle packing, and the exact 20 MiB upload boundary passed 49/49 Node tests; backup restore, Android unit tests/build and no-Internet-permission verification also passed in [run 47488134670](https://github.com/clawahmed-web/abshdy/actions/runs/47488134670). Real TripoSR inference remains unverified.
- The owner reports an RTX 3060 with 4 GB VRAM. TripoSR's upstream default is about 6 GB; reduced memory settings and CPU fallback are implemented, but device fit/quality and timing remain unverified.
- Source/model are not bundled. Local model files must be configured before launch; inference runs offline and images are removed from temporary storage after each request.

## Inserted PATCH-022-A — photo relief and printable STL preview

- Added browser-local photo-to-2.5D relief generation for JPEG/PNG/WebP images up to 8 MiB and 12 MP, with size, base, relief, contrast, and invert controls plus binary STL export in millimeters.
- Mesh checks cover finite vertices, closed edges with consistent winding, outward signed volume, and STL facet normals. This is a deterministic brightness relief, not AI reconstruction of a complete object.
- The private static preview is deployed at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site); owner sign-in is required, and live interaction review is pending.
- Unit tests passed 4/4; GitHub Actions [run 47474321665](https://github.com/clawahmed-web/abshdy/actions/runs/47474321665) passed 43/43 Node tests, syntax checks, backup restore, Android unit tests/build, and APK permission verification.
- The changes were fast-forwarded to `develop` at documentation checkpoint `0edaf1a7794365f8f5addb6da134a4466f3ab85a`; `main` was unchanged. Latest `develop` run [47477961739](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739) passed the 43/43 Node suite and Android build/permission checks.
- Android artifact [15914526988](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739/artifacts/15914526988) contains a separate local-chat APK and expires 2026-12-12. No physical printer, slicer, phone inference, or full-3D model has been tested.

## Patch 021 — First-owner setup race protection

- Initial owner setup now uses an in-process gate so overlapping requests cannot both pass the empty-store check. Save failure rolls back the in-memory owner entry.
- Added a regression that sends two simultaneous requests to a fresh local server and verifies one success, one conflict, and one stored owner without plaintext password.
- GitHub Actions [run 47409467943](https://github.com/clawahmed-web/abshdy/actions/runs/47409467943) passed 39/39 Node tests, syntax checks, backup restore (6 files / 11,774 bytes), Android unit tests/build, and APK no-Internet-permission verification.
- Android preview artifact [15881451107](https://github.com/clawahmed-web/abshdy/actions/runs/47409467943/artifacts/15881451107) expires 2026-12-11. ZIP SHA-256: `8f767254f84346a2f324b549274fa46d4ff81a6e8f92e2906e1d4af366416543`.
- Account recovery and multi-process setup races remain open.

## Patch 020 — Same-owner conversation sync

- Passive same-owner refresh now ignores stale responses, coalesces overlapping polls, and preserves the reader's position unless they are following the latest message.
- Added a mocked local-Ollama integration test where one authenticated session writes a turn and another reads it from the same conversation.
- GitHub Actions [run 47408222159](https://github.com/clawahmed-web/abshdy/actions/runs/47408222159) passed 38/38 Node tests, syntax checks, backup restore (6 files / 11,774 bytes), Android unit tests/build, and the no-Internet-permission check.
- Android preview artifact [15880616276](https://github.com/clawahmed-web/abshdy/actions/runs/47408222159/artifacts/15880616276) expires 2026-12-11. ZIP SHA-256: `0035de2a6fba9ac5441a024bf65fe7182a48af9a36afdc9a6af435b69da762dc`.
- Browser visual review, local inference, and multi-user roles remain open.

## Patch 019 — Provider streaming error handling

- Local Ollama and OpenAI-compatible stream errors now appear as failed responses instead of successful blank replies; partial text remains marked interrupted.
- GitHub Actions [run 47363213613, attempt 2](https://github.com/clawahmed-web/abshdy/actions/runs/47363213613) passed 37/37 Node tests, syntax checks, backup restore, Android unit tests/build, and the APK no-Internet-permission check. The initial Android attempt was rate-limited by Maven Central (HTTP 429); retry passed.
- Android preview artifact [15879248148](https://github.com/clawahmed-web/abshdy/actions/runs/47363213613/artifacts/15879248148) expires 2026-12-11. ZIP SHA-256: `d5f3a790294147c9bb1f5fc93ba7002aef105b3f95caed2bad93abb8ef056a45`.
- Live model/provider behavior and browser review remain open.

## Patch 018 — Selected conversation deletion

- Added a persistence regression for deleting one selected chat while preserving a sibling conversation and returning 404 on repeated deletion.
- GitHub Actions [run 47359478880](https://github.com/clawahmed-web/abshdy/actions/runs/47359478880) passed Node tests, JavaScript syntax checks, backup restore, Android unit tests/build, and APK permission verification.
- APK preview artifact [15853870862](https://github.com/clawahmed-web/abshdy/actions/runs/47359478880/artifacts/15853870862) is available until 2026-12-11.
- Browser confirmation and list-refresh review remain open.

## Patch 017 — Reversible conversation archive

- Added an owner-scoped archived conversation list and reversible archive/restore controls.
- Archiving preserves the conversation; permanent deletion remains separate. API regression tests cover invalid values, list filtering, restore, and retained content.
- [GitHub Actions run 47358386704](https://github.com/clawahmed-web/abshdy/actions/runs/47358386704) passed 34/34 Node tests, backup restore, Android unit tests/build, and APK permission verification. Browser visual and accessibility QA remain open.

## Patch 016 — Atomic conversation-store recovery

- Added startup recovery for a complete, valid temporary store snapshot left between write and rename when the main JSON file is missing.
- Added regressions for restoring saved owner conversations and for 12 concurrent conversation writes. [GitHub Actions run 47357005331](https://github.com/clawahmed-web/abshdy/actions/runs/47357005331) passed 33/33 Node tests, backup restore, Android unit tests/build, and APK permission verification; the prior restart-survival test remains.

## V120.0.0 — 2026-12-03 — Patch 001: local-first foundation

- Recovered the supplied V1 archive into the cumulative workspace and kept the original ZIP unchanged in backups/.
- Replaced the prototype's static-only flow with a Node.js 20, dependency-free API and responsive Arabic/English web interface.
- Added local owner setup/login, server-side conversation storage, local Ollama chat and image forwarding, hardware profiling, owner settings, and optional paid-provider configuration with an approval phrase.
- Added primitive mesh editing/OBJ export, an optional Docker-isolated runner, encrypted device-job payload storage, one-time device enrollment, and an Ollama worker script.
- Added Android WebView wrapper source, PWA shell caching, baseline security headers, and secret/runtime-data ignore rules.
- Added AGENTS.md, CHANGELOG.md, PROJECT_STATUS.md, and a 120-item progress ledger. Patch 001 passed its 10-test local checkpoint and source syntax checks. It was later uploaded as its own commit to develop (a4e884c94a151eae0814510596a94d215e22a210) after inspecting the existing remote; main remains unchanged. V120 remains incomplete while items remain partial or not started.

## Patch 002 — Conversation management

- Added authenticated conversation rename and delete endpoints, sidebar search, and Markdown export controls.
- Added tests for title validation, rename, deletion, and not-found behavior.
- Patch 002 passed 11 Node integration tests and syntax checks for server.mjs and web/app.js.
- Browser visual and accessibility review remain open.
- Uploaded as a separate develop commit after Patch 001; main remains unchanged.

## Patch 003 — Streaming chat

- Added streamed local Ollama and OpenAI-compatible responses, a stop control, partial-response persistence, and retry with client-message idempotency.
- Added integration coverage for streamed chunks, cancellation, retry, and completed-request replay without duplicate messages.
- Patch 003 passed 13 Node integration tests and source syntax checks. Real Ollama inference, paid-provider streaming, and browser visual review remain open.
- Uploaded as its own develop commit after Patch 002; main remains unchanged.

## Patch 004 — Same-owner conversation sync

- Added visible-chat polling every 15 seconds and a refresh when the tab becomes visible.
- Bumped the PWA shell cache so the updated chat client replaces the earlier offline copy.
- Added coverage proving two separately authenticated owner sessions share saved conversations while unauthenticated visitors remain blocked.
- Patch 004 passed 14 Node integration tests and JavaScript syntax checks.
- This is same-owner synchronization; multiple accounts and role-based account isolation remain unimplemented.
- Uploaded as its own develop commit after Patch 003; main remains unchanged.

## Patch 005 — Project chats and shared library

- Added project workspaces that group conversations and let new chats inherit the selected project.
- Added project-scoped prior-chat retrieval, with relevant earlier messages supplied as reference context in new requests.
- Added global and project-specific owner rules, plus file upload, download, search, and matching text/source excerpts in chat context.
- Library files stay in ignored local runtime storage; uploads are limited to 8 MB. Automatic retrieval scans the 40 newest eligible text/code files (first 64 KB each) and includes up to four matching excerpts.
- Added integration coverage for project filters, global/project rule scopes, file persistence/download, matching prior-chat recall, and exclusion of another project's content.
- Patch 005 passed 15 Node integration tests and JavaScript syntax checks. Browser visual review, OCR/document extraction, and multi-account isolation remain open.
- Uploaded as its own develop commit after Patch 004; main remains unchanged.

## Patch 006 — Local OCR

- Added an authenticated OCR endpoint for JPEG, PNG, and WebP images, with MIME/signature checks, an 8 MB size limit, and language-name validation.
- Runs optional local Tesseract with direct process arguments, a 30-second timeout, a bounded response, and temporary-file cleanup.
- Added an image-chat control that places extracted text in the prompt for user review before it is sent or saved.
- Added mocked-process integration coverage for OCR output, authorization, signature mismatch, and temporary image removal.
- Patch 006 passed 16 Node integration tests and JavaScript syntax checks. The real Tesseract engine and Arabic/English accuracy were not tested because Tesseract is not installed here.
- Uploaded as its own develop commit after Patch 005; main remains unchanged.

## Patch 007 — Library maintenance

- Added authenticated rule editing, scope updates, and deletion, plus file deletion with local binary cleanup.
- Added bilingual edit/delete controls with a confirmation step before removing saved files or rules.
- Added integration coverage for rule updates, scope changes, owner authorization, file removal, and missing-file behavior.
- Patch 007 passed 17 Node integration tests and JavaScript syntax checks.
- Uploaded as its own develop commit after Patch 006; main remains unchanged.

## Patch 008 — Sign-in throttling

- Added an in-memory per-source-address sign-in limit: eight failed attempts in a ten-minute window, followed by HTTP 429 and a Retry-After header.
- Clears the failure bucket after a successful login and bounds the number of tracked addresses.
- Added integration coverage proving the ninth attempt is blocked and the retry delay is reported.
- Patch 008 passed 18 Node integration tests and JavaScript syntax checks.
- Uploaded as its own develop commit after Patch 007; main remains unchanged.

## Patch 009 — Cumulative checkpoint packaging

- Added a dependency-free ZIP package command that leaves its timestamped output and SHA-256 sidecar outside the source tree.
- The package excludes local runtime data, credentials, model/build outputs, and common key files; it preserves the original V1 ZIP byte-for-byte.
- Added an embedded SHA-256 file manifest and test report. The packager extracts every ZIP entry in memory, checks size and CRC, and verifies each manifest hash before writing the archive.
- Added archive tests for UTF-8 paths, extraction, corruption detection, secret filtering, and runtime-file exclusions.
- Patch 009 passed 19 Node integration tests and six JavaScript syntax checks. Android builds, real model inference, browser visual QA, and a backup restore drill remain open.
- Uploaded as its own fast-forward commit to develop after the previous patch; main remains unchanged.

## Patch 010 — Context-limit continuation

- Added detection for recognizable model context-window/length errors and a bilingual notice that the original chat remains saved.
- Added an explicit “Continue in a new chat” action that preserves the project and copies up to the latest 16 messages / 12,000 characters with new message IDs; the source conversation is left untouched.
- Added a notice when older text was omitted or attached images were not transferred. Continued chats skip duplicate auto-retrieval from their immediate source chat.
- Added integration coverage for context-limit signaling, creating the handoff conversation, project scope, preserving the source, and using transferred history on the next model request.
- Patch 010 passed 20 Node integration tests and six JavaScript syntax checks. Provider-specific error wording and browser visual review remain open.
- Added patches/DETAILED_PLAN.md with detailed scope and acceptance checks for all 120 work items; statuses reflect the current evidence.
- Uploaded as its own fast-forward commit to develop after Patch 009; main remains unchanged.

## Patch 011 — Safe V1 backup restore drill

- Added `npm run verify:backup`, which restores the preserved V1 ZIP into an isolated, uniquely named system-temporary folder.
- The drill rejects absolute and traversal paths, writes files without overwriting, reads every file back and compares bytes, then removes only its verified temporary folder.
- Added test coverage for restored file contents and path traversal rejection.
- The real V1 archive restored 6 files (11,774 bytes) from 8 entries; cleanup completed. Its SHA-256 remained `7b4855ef4d55ad0375d42205ee771a17b1f335be0325795eab8e97527cd1c09a`.
- Patch 011 passed 21 Node integration tests and seven JavaScript syntax checks. The final V120 release review remains open.
- Uploaded as its own fast-forward commit to develop after Patch 010; main remains unchanged.

## Prior version

- backups/Abshdy_V1_prototype.zip is the preserved V1 baseline and is not modified by V120.

## Patch 012 — Image size boundary and source repair

- Added exact 8 MiB acceptance and 8 MiB + 1 byte rejection regression checks for both chat routes and OCR, with mock providers and no image persistence.
- Repaired previously truncated server and web client code using intact Patch 009 ranges; preserved available Patch 010 continuation logic.
- GitHub Actions run 47103760633: 22/22 tests and V1 restore passed; Android APK build was blocked by absent SDK tools and setup was subsequently added.
- Verified on `chatgpt/patch-012`; pending develop reconciliation and real model/browser/Android verification.

## Patch 013 — Bilingual OCR verification

- Four synthetic Arabic/English printed fixtures tested with real Tesseract; zero character errors on these samples. 22 Node tests passed in run 47104800279.
- Fixed Android preview SDK package selection; APK build not yet verified.
- Documented owner priority for 5,000 distinct handwriting/prescription evaluation images; training and acquisition pending.

## Inserted patch 013-F — Local Android image/OCR preview

- Added Android image selection for local OCR transcription or image description through a LiteRT-LM-compatible multimodal model. JPEG, PNG, and WebP are bounded to 8 MiB, 4096 pixels per dimension, and 12 megapixels; inputs stay on device.
- Added regression tests for type, byte, and dimension limits. CI run 47162199802 passed Node tests (28/28), backup verification, Android unit tests, debug APK build, and a scan confirming the APK has no Internet permission.
- APK artifact: [Abshdy-Android-preview](https://github.com/clawahmed-web/abshdy/actions/runs/47162199802), artifact ID `15755690162`.
- The multimodal path has not been tested with a real compatible model on a physical phone. The APK does not bundle a model; OCR output remains a draft for human review, especially for prescriptions. This inserted patch does not increment the original 120-patch count.

## Patch 014 — Consistent image payload validation

- Added one validator shared by regular chat, streaming chat, and OCR. It enforces JPEG/PNG/WebP MIME, valid padded or unpadded Base64, the 8 MiB decoded-byte limit, and matching file signatures.
- All three routes now return consistent 400/413/415 errors and reject invalid inputs before saving a message or calling a model/OCR process.
- Added integration assertions for invalid Base64, MIME, and signature across the three routes, alongside exact 8 MiB and 8 MiB + 1 byte coverage. Local Node suite passed 28/28; syntax checks and backup restore drill passed. GitHub Actions [run 47343486869](https://github.com/clawahmed-web/abshdy/actions/runs/47343486869) passed Node tests, backup verification, Android unit tests/build, and the no-Internet-permission check.
- Real image decoding and live model/OCR accuracy remain separate, unverified checks. Inserted 013-A device/model testing and the 013-B 5,000-image benchmark remain open.
- Follow-up source review found no verified no-cost set meeting the full 013-B language and prescription target. The 013-A/013-B checks remain open. Original Patch 015 now has a loopback smoke command with passing mocks and CI; real Ollama inference remains unverified.

## Inserted patch 013-B — Document-disjoint split validation

- Required a stable parent `documentId` in every benchmark manifest row and reject crops of the same document appearing in different splits.
- Added tests for missing parent IDs and cross-split document reuse. [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557) passed Node 28/28, backup verification, Android debug APK build, and the no-Internet-permission check.
- No dataset acquisition, 5,000-image evaluation, or model training is claimed.

## Inserted PATCH-065-G — multi-part 3MF export

- Added a browser-local 3MF package export that keeps every scene part separate, carries world-space millimeter geometry and per-face material colors, and refuses open or invalid parts. The package is bounded by part, geometry, and output-size limits.
- Added bilingual export controls, clear print-readiness errors, and a slicer note that color support varies. Focused 3D/UI checks passed 76/76. GitHub Actions [run 47619651797](https://github.com/clawahmed-web/abshdy/actions/runs/47619651797) and OCR [run 47619651859](https://github.com/clawahmed-web/abshdy/actions/runs/47619651859) passed; preview [preview-b08a140dfd7d](https://github.com/clawahmed-web/abshdy/releases/tag/preview-b08a140dfd7d) contains the APK, full source ZIP, and SHA-256 sums.
- Limits: no slicer import or physical print was performed. TripoSR weights and real image inference on the Lenovo/HONOR device remain unverified. PATCH-065-G is inserted work and does not change the original 120-patch numbering.

## Inserted PATCH-065-H — download separate printable STL parts

- Added one ZIP download containing a separate binary STL for every printable scene part, with world-space millimeter geometry, safe filenames, and a short parts manifest. Every part must pass closed-mesh validation; STL has no colors, so 3MF remains the color-capable option when the slicer supports it.
- Focused 3D/UI tests passed 80/80. GitHub Actions [run 47620938069](https://github.com/clawahmed-web/abshdy/actions/runs/47620938069) and OCR [run 47620938222](https://github.com/clawahmed-web/abshdy/actions/runs/47620938222) passed; preview [preview-68264ed5a4c4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-68264ed5a4c4) contains APK, source ZIP, and SHA-256 sums.
- No slicer import or physical printing was tested. TripoSR inference on the target computer remains unverified. Inserted PATCH-065-H does not change the original 120-patch numbering.


G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. Develop [49675952386](https://github.com/clawahmed-web/abshdy/actions/runs/49675952386) passed Node (257 passed, 2 skipped, 0 failed), both Android builds and unified APK publication. Real loopback TLS fixture test 158 passed. [Chromium 49675952389](https://github.com/clawahmed-web/abshdy/actions/runs/49675952389) and [OCR 49675952318](https://github.com/clawahmed-web/abshdy/actions/runs/49675952318) passed. [Unified release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ca827b261fec) includes a 397,259,947-byte APK. Physical handset, live Wikipedia and actual third-party assistant compatibility remain unverified; no automatic ChatGPT app integration.


## PATCH-071 — one-time device invitation lifecycle hardening (candidate)

- Centralize invitation hashing, expiry checks, single-use claiming, and revocation in `lib/device-invites.mjs`. Only SHA-256 hashes are stored; comparisons use constant-time equality.
- Enrollment claims an invite synchronously before its first await, so concurrent requests in one server process cannot both claim it. If persistence fails, the in-memory device and claim are rolled back.
- Add owner-only `POST /api/admin/device-invites/revoke` accepting the raw invite token; it revokes only an active, unused, unexpired invite and persists the change. The raw token is never stored.
- Focused tests cover hash-only storage, exactly-once consumption, 32 concurrent claims, expiry boundary, malformed tokens/records, revocation, and used-invite rejection.
- This remains a candidate until exact-head CI and route-level owner/unauthorized/persistence-failure tests pass. No multi-process transaction guarantee is claimed; deployments must remain single-writer unless storage locking is added.

## PATCH-071 follow-up — invitation lifecycle edge cases

- Treat any non-null `usedAt` and `revokedAt` timestamp as terminal, including numeric zero, in both consume and revoke paths.
- Added unit tests for zero-valued used/revoked timestamps. Exact-head CI is pending.

## PATCH-073 — trusted reverse-proxy and worker URL guard (candidate)

- Do not trust `X-Forwarded-Proto` merely because `ABSHDY_TRUST_PROXY=true`: that setting now trusts loopback peers only. Non-loopback proxies must be listed as exact comma-separated peer IPs.
- Require one unambiguous `X-Forwarded-Proto: https` value from a trusted peer; reject comma-separated chains and untrusted senders.
- Apply one shared worker-server URL policy to enrollment and the worker runtime: remote hosts require HTTPS; HTTP is limited to explicit loopback names/addresses; embedded credentials and URL paths/query/fragments are rejected, and worker-to-server requests refuse redirects to prevent credential/body forwarding.
- Automated unit tests cover proxy allowlists, loopback trust, spoofed forwarded headers, protocol ambiguity, worker HTTP/HTTPS policy, IPv6 loopback, and malformed origins, and redirect rejection before credentials or bodies reach the redirect target.
- Existing TLS bridge integration tests exercise certificate validation with a generated CA fixture. A live reverse-proxy deployment with a publicly trusted certificate remains an operator verification item.


## PATCH-077 follow-up — worker heartbeat recovery

- Extracted the worker heartbeat scheduler into `lib/worker-heartbeat.mjs`. It sends immediately, schedules the normal cadence after success, retries transient failures after 5 seconds, prevents overlapping requests, and cancels future attempts on stop.
- Integrated the scheduler into `workers/ollama-worker.mjs`; failed scheduler heartbeats are no longer swallowed until the next fixed 20-second interval.
- Added real loopback HTTP tests using the production `workerFetch` wrapper for a 503-then-success recovery, single-flight behavior when requests are slow, and cancellation of a pending retry.
- This remains a controlled scheduler/HTTP fixture, not a spawned full worker process, a second device, live Ollama, or a physical handset.
- Exact-head CI for this follow-up is pending. Continue PATCH-077 with worker-process lifecycle coverage only if a safe injectable entry point can be added without triggering token-file reads on import; then proceed to PATCH-078.


## 2026-12-23 — PATCH-080 exact-head verification

- V120 run [51356914450](https://github.com/clawahmed-web/abshdy/actions/runs/51356914450) passed on `ce9983f42243d41ab3066a8cb1de9e779d43b09b`: Node 300 total / 298 passed / 0 failed / 2 skipped, syntax, backup restore and source packaging.
- Android debug and unified APK builds, bundled model, strict offline permission, unified APK identity/permission/model checks and artifact uploads passed. Preview publication was skipped.
- Nginx configuration checks are static only; no live Nginx, public DNS/certificate, firewall, remote worker or off-host backup verification is claimed. PR #23 remains Draft and unmerged.


## PATCH-081 — injectable worker runtime (candidate)

- Extracted worker polling, heartbeat, local inference and result reporting into an injectable runtime, leaving credential-file reads and hardware detection in the CLI entrypoint.
- Added controlled lifecycle tests for retry after scheduler failure, successful job completion, reporting model failures, heartbeat shutdown, redirect safety, invalid server URL rejection, and side-effect-free CLI import.
- Exact-head CI is pending; no spawned process, live Ollama, remote worker, multi-device or physical handset test is claimed.


## Unreleased — PATCH-084

- Connect SIGINT/SIGTERM from the worker CLI to the runtime AbortSignal so cancellation follows the existing heartbeat cleanup path.
- Add isolated tests for signal mapping, idempotent listener cleanup and invalid dependencies. OS-level signal delivery and live worker execution remain unverified.


## PATCH-102 — browser focus and narrow viewport verification
- Extended the existing Playwright/Chromium browser QA to assert visible keyboard focus after Tab navigation.
- Added 280px to the horizontal-overflow and screenshot viewport sweep (existing 768/390/320 widths retained).
- Reuses the pinned browser runner and loopback-only fixture. Exact-head browser QA pending.

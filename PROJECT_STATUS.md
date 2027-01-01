## PATCH-101 — responsive shell and accessibility contracts (candidate; CI pending)

Added source-level Node contracts for viewport metadata, semantic shell landmarks, keyboard-visible focus, tablet/phone/narrow-phone breakpoints, reduced-motion behavior, dialog semantics and live status regions. Exact-head Node CI pending. This is not browser automation or visual QA; manual browser, RTL, font-scaling and physical-device checks remain open. See `patches/PATCH-101.md`.

## PATCH-100 — accessible bilingual network-mode status (exact-head CI verified)

Added concise bilingual dialog copy, explicit screen-reader descriptions for unavailable/offline/online-tools states, and centralized status text. Two JVM tests cover copy and accessibility state mapping. Exact-head run 53167216181 passed Node and Android preview builds; no TalkBack, font-scale, RTL, or physical small-screen QA is claimed. See `patches/PATCH-100.md`.

## PATCH-099 — offline/online transition and grant-reset tests (exact-head CI verified)

Added a pure network-mode transition result used by the actual Android Offline action. It clears direct-web and peer-bridge grants together with the master gate; selecting Online later does not restore either grant. The no-INTERNET build remains fail-closed. Expanded JVM policy coverage from three to six tests: unavailable build, fresh-session offline state, independent service grants, offline-to-online grant reset, and mode labels. Exact-head GitHub Actions run 53165673953 passed Node and Android builds and checks; no physical handset or live provider test is claimed. See `patches/PATCH-099.md`.

## PATCH-098-F1 — worker lease restart test reconciliation (candidate; exact-head CI pending)

PATCH-098 exact-head Node run completed 334 tests: 328 passed, 4 failed, 2 skipped. Logs confirm two owner-only job-creation requests used a stale in-memory session after server restart (HTTP 401 vs 201); one rollback assertion expected undefined where persisted JSON returned null; and one restart assertion expected plaintext although worker results are encrypted at rest. F1 re-authenticates after restart, uses nullish assertions for optional persisted fields, and verifies encrypted-at-rest plus authorized API decryption. Signal tests 316–320 passed. Exact-head CI pending; no local execution claimed.

## PATCH-098 — worker signal integration CI repair (candidate; exact-head CI pending)

PATCH-097's exact-head Node job reached test 317, where both spawned-process SIGINT/SIGTERM cases timed out after 8 seconds; the workflow was cancelled. Replaced dynamic source/stdout polling with a dedicated child fixture and IPC readiness/abort acknowledgements, removed the duplicate PATCH-097 boundary test, and strengthened the oversized-record read-only assertion. PATCH-097 Android passed; Node did not. PATCH-098 exact-head CI is required; no local execution is claimed.

## PATCH-097 — owner metadata byte-limit boundary (candidate; exact-head CI pending)

Added a regression accepting a valid owner record at exactly 16 KiB, complementing PATCH-096's rejection above the limit. No local execution or CI success is claimed.

## PATCH-087 — scheduler lease integration (candidate; exact-head CI pending)

The HTTP scheduler now issues a bounded lease ID with each job claim, persists ownership/expiry, reclaims expired leases before polling, and requires the current lease ID for result submission. Stale or missing lease IDs are rejected with HTTP 409. The worker carries the lease ID into both success and failure submissions. Claim and completion mutations restore the in-memory job snapshot if persistence fails. This remains a single-process store guarantee; no cross-process transaction/locking is claimed. Exact-head CI is pending; no live Ollama, remote worker, or handset test is claimed.

## PATCH-080 — production TLS/proxy deployment review (candidate; exact-head CI pending)

Added an Nginx same-host TLS termination example, static configuration regression checks, and an operator checklist for proxy trust, firewall boundaries, certificate renewal, secret/data permissions, log redaction, backups and restore. Configuration guidance only: no public certificate, DNS, firewall, production proxy, or remote worker was tested. Trust proxy boolean is safe only for a loopback proxy; a separate proxy host requires exact peer-IP allowlisting. Exact-head CI pending.

## PATCH-079 — worker device token rotation (exact-head CI verified)

Added an owner-only credential-rotation endpoint for active enrolled devices. It returns a fresh bearer token once, stores only its SHA-256 hash, rejects the old token, and fails queued/running jobs tied to the rotated identity. Persistence failure restores the previous in-memory credential and affected job states. Integration tests cover old-token rejection, new-token acceptance and hash-only storage. Exact-head V120 CI run 51286992758 passed: Node tests and Android preview; preview publication was skipped by workflow conditions. No physical worker or live Ollama test is claimed. Resume: PATCH-080 production TLS/proxy deployment review.

## PATCH-070 — low/high hardware recommendation fixtures (candidate; CI pending)

Added deterministic fixtures for a 4 GiB GPU, 12 GiB GPU, 32 GiB RAM fallback, exact budget ceilings, one-byte-over candidates, and unknown resources. Tests verify the largest installed model under the advisory budget is selected without reordering the source list. These are synthetic policy fixtures only; they do not measure device hardware, inference speed, or successful model loading. Stacked on PATCH-069 candidate; exact-head CI pending.

# Abshdy AI V120 project status

## PATCH-071 follow-up — persistence failure regression (2026-12-22)

- The baseline PATCH-071 exact-head Node/backup/Android run 51069902395 passed; Chromium run 51069902397 passed. These runs predate the persistence-failure follow-up below.
- Fixed a poisoned persistence queue: a failed atomic store write no longer causes every later save in the same process to fail. Subsequent writes recover the queue while preserving serialization.
- Added an integration fault-injection test for enrollment and invitation revocation. It temporarily makes the store destination unreplaceable, verifies that device/invite state rolls back, restores the store, then verifies a later save succeeds. The test also checks that raw invitation and device tokens are absent from persisted JSON.
- Follow-up head `2c239c05a0297f76234c873377096d39aa74c6ea` adds zero-timestamp lifecycle tests and fixes the matching revocation guard. Exact-head CI is running/pending. The single-process concurrency guarantee remains limited to one server process; multi-process storage locking/transactions are not implemented.


## PATCH-069 — manual model selection (candidate; verification pending)

The Web model picker now persists an explicit installed-model choice in the current browser, prioritizes it over the hardware suggestion, explains the recommendation basis and memory headroom, and offers a reset to the current suggestion. Unit tests are added. Browser QA, Android behavior, and exact-head CI are pending; no release or merge is claimed.

## PATCH-068-H2 — encrypted chat transfer (pending verification)

H2 implements encrypted text transfer using AES-256-GCM, random 16-byte salt, random 12-byte nonce, PBKDF2-HMAC-SHA256 at 600,000 iterations and authenticated fixed version header. Shared binary .abchat format; passphrase 12–128 printable ASCII characters for Android/Web consistency, never intentionally persisted or sent. Old plaintext import remains possible after explicit warning. Android merge accepts identical histories or exact prefix extensions only; conflicts leave local history untouched. Web import still creates a new conversation. Independent Python-generated interop vector is tested on both implementations, plus tamper/wrong-passphrase and merge checks. No cloud sync or real handset validation yet. Candidate CI pending.

H1 reconciled candidate 49681959740 (Node and Android) and 49681959800 (Chromium) passed; promoted ad078ba to develop. Release and physical handset checks pending.

## PATCH-068-H1 — chat transfer (candidate CI verified)

H1 introduces manual local text history transfer between Android and authenticated Web using versioned JSON (up to 40 messages, 6000 characters each, 1.5 MB file). Explicit file picker and consent. No automatic network sync, no credentials/settings/attachments exported, no model execution during import. Web import creates a new conversation owned by the current account; Android import requires an empty history and rechecks before applying. Files are plaintext: user must store and transfer securely. Tests cover validation, limits, owner isolation and preserving existing chats. Candidate runs 49676742972 (Node and Android) and 49676742899 (Chromium) passed; physical file-picker/round-trip QA pending.

## PATCH-068-G6 — integration QA (candidate CI verified)

G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. G6 candidate CI 49675296636 passed Node (including real loopback TLS fixture) and Android; Chromium 49675296701 passed. Promoted ca827b2 to develop. G5 unified APK publication 49675131129 succeeded. Physical phone/real assistant QA remains pending.

## Inserted PATCH-068-G5 — task routing (candidate CI verified)

G5 introduces a task router in chat and Tools. Local is always the default. Wikipedia, paired peer and manual ChatGPT handoff are offered only if enabled, compatible and the draft fits the chosen provider limits; recheck draft and capabilities at selection. Each external path still uses existing review and confirmation. Local fallback on lookup/peer failure or expired peer session requires explicit confirmation and restores only a draft, never silently sends or executes. Source attribution remains in Wikipedia and peer result dialogs. No automatic external routing, paid inference, or new OS permissions. Three JVM test groups cover provider availability, default route and bounded fallback. G5 candidate run 49663951834 passed Node and Android checks and was promoted to develop. G4 unified release run 49663564106 passed publication; one APK at preview-04a8943c9b6f. Physical device QA remains pending.

## Inserted PATCH-068-G4 — unified Android modes (candidate CI verified)

G4 consolidates public Android distribution into one unified APK using original package com.abshdy.app and versionCode 121. Same local model, history and tools in both runtime modes. In-memory master direct-network switch defaults off on new activity creation; separate Wikipedia/peer opt-ins and confirmations remain required. Selecting Offline cancels active clients and drops peer credentials. External browser/app handoff remains separately controlled. Unified manifest declares INTERNET; offline mode is application-level, not an OS permission guarantee. CI still builds/tests strict no-INTERNET debug variant but publishes only unified APK, source ZIP, checksums. No automatic migration from old com.abshdy.app.connected; do not uninstall until data preservation is considered. Existing debug preview update depends on matching signing certificate. Three JVM policy test groups added. G4 candidate [49653232126](https://github.com/clawahmed-web/abshdy/actions/runs/49653232126) passed Node and Android build/unit/model/permission checks; browser [49653232231](https://github.com/clawahmed-web/abshdy/actions/runs/49653232231) passed. Promoted 04a8943 to develop; publication and handset runtime/migration QA pending.

## Inserted PATCH-068-G3 — app action permissions (candidate CI verified)

G3 adds per-action opt-in permissions for SMS and email drafts, calendar event editor, and map search, available in both variants. Android's fixed official intents hand off only user-entered, validated and individually confirmed fields; final send/save/navigation remains in the receiving app. Existing app-launch/sharing settings are enforced at dispatch; peer bridge can now be disabled centrally and an active request cancelled. Local rolling handoff audit contains only timestamp/action/outcome (30 entries) and can be cleared; chooser launch is not evidence of task completion. No new Android permissions, accessibility automation, background control, remote tool execution, or actual messaging/calendar-write privileges. Three JVM policy test groups cover gates, bounds and metadata-only log. G2 develop release [49648711162](https://github.com/clawahmed-web/abshdy/actions/runs/49648711162) succeeded and dual APKs published. G3 candidate [49649125055](https://github.com/clawahmed-web/abshdy/actions/runs/49649125055) passed Node and both Android build/test/model/permission checks; promoted 081e33f to develop. Actual app handler/phone QA pending.

## Inserted PATCH-068-G2 — authenticated text peer bridge (candidate CI verified)

G2 introduces explicit text-only peer protocol with HTTPS capability and task endpoints; temporary in-memory pairing with random 256-bit session token, 15-minute maximum, cancellation on background, explicit confirmation per task, fixed paths, TLS trust, no redirects, bounded payloads and replies, no tools/files/history sharing. Laptop reference adapter calls a configured loopback-only OpenAI-compatible local assistant /v1/chat/completions API, no API key or remote inference service. It requires user-managed trusted TLS cert/key and compatible local assistant endpoint. Node protocol tests use loopback fixture (not production HTTP); JVM policy tests cover origin, consent/expiry and bounds. No actual Mark LVIII or ChatGPT app integration, no physical peer/device test yet. G2 candidate [49638239134](https://github.com/clawahmed-web/abshdy/actions/runs/49638239134) passed Node, Android and dual-APK checks; [Chromium 49638239534](https://github.com/clawahmed-web/abshdy/actions/runs/49638239534) passed. Promoted d3d04dc to develop. Actual TLS peer/device integration is pending.

## Inserted PATCH-068-G1A — source reading (candidate CI verified)

G1A adds a separate confirmed Wikipedia article introduction lookup after search selection using the MediaWiki TextExtracts plain-text API, bounded by page ID and 1000 characters. Results display source title/link and untrusted excerpt; optional explicit insertion replaces the local chat draft without sending or executing it. Offline variant unchanged; direct lookups remain opt-in. Tests cover endpoint/opt-in, sanitized excerpt and draft limit. No general web crawler, automatic ChatGPT integration, or peer pairing implemented yet. G1A candidate [49621817211](https://github.com/clawahmed-web/abshdy/actions/runs/49621817211) passed Node, both Android variants and isolation checks; promoted 8437d1c to develop. Real phone/provider QA pending.

## Inserted PATCH-068-G1 — optional direct lookup (candidate CI verified)

G1 starts the approved optional connection scope with separate Android Connected debug-signed build (application ID com.abshdy.app.connected), INTERNET only in that variant, strict HTTPS and disabled legacy WebView. Default debug APK and local inference unchanged; direct lookup defaults off and each query requires separate review/confirmation. Fixed Arabic/English Wikipedia API host and path, encoded user query only, no redirects, normal certificate validation, bounded responses, timeouts and cancellation on leaving foreground; up to five plain titles with numeric source links. No chat history/files/credentials sent. No direct OpenAI API, hosted inference, arbitrary web retrieval, laptop pairing or automation yet. Four JVM test groups cover opt-in, endpoint, response bounds, source links; CI builds both packages and verifies permissions, IDs and embedded model. G1 candidate [49620663088](https://github.com/clawahmed-web/abshdy/actions/runs/49620663088) passed Node, Android tests/build for both APKs, embedded model integrity and separate permission/application-ID checks. Promoted verified candidate f2661de to develop; live provider and physical phone tests pending.

## Inserted PATCH-068-D6 — browser QA and UI fixes (candidate CI verified)

D6 fixes initial session interaction gate, stale model selection and Send availability after server loss, tablet account access, narrow Home layout, and service-worker cache scope/fallback. Adds actual Chromium QA workflow with real loopback Abshdy server and deterministic mock Ollama, temporary account/data, desktop/tablet/phone screenshots, auth, Home preferences, navigation, fixture Send, model disconnect and logout checks. No actual inference, Android device or external integration tested by this workflow. D6 candidate browser [49595176690](https://github.com/clawahmed-web/abshdy/actions/runs/49595176690) passed real Chromium UI with loopback fixture, and [49595176750](https://github.com/clawahmed-web/abshdy/actions/runs/49595176750) passed Node, Android, bundled model integrity and no-INTERNET checks. Candidate release skipped by design. Physical Android inference and external integrations remain untested.

## Inserted PATCH-068-D5 — Web home workspace (candidate CI verified)

D5 adds a bilingual desktop/mobile Home dashboard using existing same-origin status, actual authenticated project/current-list chat counts, selected model, ready/offline/no-model/thinking states; role-gated shortcuts preserve Chat, Library, Studio, Sandbox and Admin. Five procedural CSS avatars and three scoped Home palettes persist only UI preferences; reduced-motion respected. Mobile sidebar account controls remain reachable and chat viewport gets a minimum height. No new network routes or paid inference. Four Node test groups cover preference validation, actual status, navigation role gating and storage failures. D5 candidate [CI 49587678552](https://github.com/clawahmed-web/abshdy/actions/runs/49587678552) passed Node 254/256 (2 skipped, zero failures), backup, Android unit/build, embedded model and no-INTERNET checks. Publish skipped by design on candidate branch. Real browser and device QA pending.

## Inserted PATCH-068-D4 — settings and integrations (CI verified)

D4 adds settings center with actual model-file/free-space/microphone status, Android app permission settings, persisted dictation language and opt-out switches for text handoff, external browser and launching apps. Adds explicit Google browser search, manual copy-and-open ChatGPT from current draft, ordinary number dialer (never calls automatically), and app-info handoff for selected installed apps. Three JVM policy test groups validate search encoding, phone number validation and settings gating. No direct Internet permission, no OpenAI API, no accessibility automation, no background collection or auto-send. D4 [CI 49586098448](https://github.com/clawahmed-web/abshdy/actions/runs/49586098448) initially failed Maven Central HTTP 429, then passed Node, Android, bundled model integrity, no-INTERNET and publication on retry. [OCR 49586098455](https://github.com/clawahmed-web/abshdy/actions/runs/49586098455) passed. [D4 APK](https://github.com/clawahmed-web/abshdy/releases/tag/preview-616f0b4c8788) 397,227,235 bytes. Physical QA pending. G connected transport and in-app controls remain separate.

## Inserted PATCH-068-D3C — same-phone handoff and app launcher (CI verified)

Adds explicit same-phone plain-text handoff via Android Sharesheet (draft or last response, review and confirm), receiving ACTION_SEND text/plain up to 1500 characters into a reviewed editable draft, direct ChatGPT launch if installed or user-confirmed website fallback, HTTPS-only external browser handoff, and a user-selected installed-app launcher. No automatic send, login scraping, accessibility service, background surveillance, or reading third-party app data. No INTERNET permission or paid inference. Three JVM policy test groups cover payload limits and URI validation. Real ChatGPT share compatibility, external app launch, Send inference and device UI require physical testing. Direct network bridge, opt-in API and in-app control are future G work.

D3B CI [49583165959](https://github.com/clawahmed-web/abshdy/actions/runs/49583165959) and [OCR 49583165877](https://github.com/clawahmed-web/abshdy/actions/runs/49583165877) completed successfully. Physical UI remains unverified.

## Inserted PATCH-068-D3B — AI Hub roster (CI verified)

Owner approved AI Hub for external assistants (including Jarvis/Mark-compatible adapters). D3B adds Home and Tools entries and an offline roster: add/remove up to 20 unique named assistant profiles, select intended Local API/MCP/custom/Bluetooth connector, store an optional nonsecret device note. All registrations explicitly disconnected; no pairing, transport, model inference delegation or external execution yet. Three JVM test groups cover input validation, duplicates and capacity. No new permissions; local-only bundled model remains default. Full bridge reserved for G, after UI D4–D6 and prior planned work.

See [G bridge plan](patches/PATCH-068-G-PLAN.md).

## Inserted PATCH-068-D3A — bundled default text model (CI verified)

Owner requests a usable bundled model instead of manually importing it. Android preview CI downloads pinned Apache-2.0 Qwen3-0.6B INT4 no-think LiteRT-LM (347,251,840 bytes), verifies size and SHA-256, includes attribution/license, and verifies the packaged bytes. No weights committed; no app INTERNET permission. On first launch the app streams the included model into private storage, checks hash and size, preserves existing models and explicit deletion, and reports progress. Setup remains actionable without a model; lean builds route to import. Two JVM test groups for verified copy and rejection of malformed/cancelled copies. CI [49581204987](https://github.com/clawahmed-web/abshdy/actions/runs/49581204987) passed Android unit tests, APK build, bundled-model checksum verification, absence of INTERNET permission, Node tests and publication. [OCR 49581204940](https://github.com/clawahmed-web/abshdy/actions/runs/49581204940) passed. [Release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e1c8b5a52c91) published a 397,194,315-byte APK. Actual first launch/inference and Send on a device remain unverified.

## Inserted PATCH-068-D3 — character movement and placement (CI verified)

Adds locally persisted small/medium/large avatar size, left/right/center header placement, gentle/normal/lively motion speed, and optional touch reactions. The five vector characters now use state-dependent eye/brow/mouth poses, periodic blinking, bounded gaze tracking during touch, brief reaction highlights, and subtle movement; no actual emotion detection, audio phoneme lip-sync, 3D rig or system overlay. Layout caps size and falls back from center on short screens; system/user motion disablement is honored. Customization previews size, placement, speed and state before save. Four JVM policy test groups cover defaults, bounds, reduced motion and state poses. D3 CI [49579689248](https://github.com/clawahmed-web/abshdy/actions/runs/49579689248) passed Android, Node and publication; [OCR 49579689126](https://github.com/clawahmed-web/abshdy/actions/runs/49579689126) passed. Physical visual/touch validation remains pending. No additional permissions or memory work.

## Inserted PATCH-068-D2 — home dashboard and navigation (CI verified)

Adds a native four-page shell (Home/Dashboard, Chat, Tools, Settings) with bottom navigation and Home back behavior. Dashboard shows actual operation state, local history count and model-file readiness without claiming inference was verified. Tools reuse existing camera/screenshot, dictation and explicit command flow; settings retain model import/delete, chat clearing and appearance. Chat draft survives page switches; voice stops when leaving chat. Keyboard and short-height layouts compact Chat; themes apply to all pages. Four JVM policy test groups cover navigation, readiness, vision gating and compact layout. No new permissions or memory features. D2 CI [49578539158](https://github.com/clawahmed-web/abshdy/actions/runs/49578539158) passed Node tests, backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49578539021](https://github.com/clawahmed-web/abshdy/actions/runs/49578539021) passed. [D2 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-84c5c78ea4db) published 49,937,365-byte APK. Physical navigation/layout remains unverified.

## Inserted PATCH-068-D1 — chat interface and customization studio (CI verified)

Adds native chat bubbles with selectable bilingual text, a compact composer, direct vision/command shortcuts, keyboard-aware compact mode on Android 11+, three persisted themes and three font sizes. Adds cat and turtle vector avatars, live customization preview for all five runtime states, color/style/name/motion selection and reset-before-save. Preserves prior local-only inference, permissions and history. Four JVM policy test groups added; D1 CI [49577235654](https://github.com/clawahmed-web/abshdy/actions/runs/49577235654) passed Node 250/252 (2 skipped, 0 failures), backup, Android JVM tests, APK build, no-INTERNET permission check and publication. [OCR 49577235694](https://github.com/clawahmed-web/abshdy/actions/runs/49577235694) passed. [D1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd1915152fe6) published a 49,920,981-byte APK. Physical layout and customization behavior remain unverified.

## Inserted PATCH-068-D — Android interactive avatar (CI verified)

Adds a compact native Android header and collapsible tool panel; original vector robot, orb and fox characters, four accents, editable display name and optional motion persisted locally. Listening uses recognizer callbacks, speaking uses TTS utterance callbacks (stale utterances ignored), thinking tracks text/image inference and working tracks other busy operations. Animation pauses offscreen and respects disabled system animations. Four JVM policy test groups cover state priority, profile defaults/limits, and stale speech events. No extra permissions or third-party assets. D CI [49575517088](https://github.com/clawahmed-web/abshdy/actions/runs/49575517088) failed initially due Maven Central HTTP 429; retry passed Android unit tests, APK build, no-INTERNET permission and publishing. Node 250/252 (2 skipped, 0 failures), backup and [OCR 49575516928](https://github.com/clawahmed-web/abshdy/actions/runs/49575516928) passed. [D preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-afd60d87aabf) published 49,920,981-byte APK. Physical layout and audio animation remain unverified.

## Inserted PATCH-068-C1 — full camera and one-shot capture (CI verified)

Adds full-size camera capture via EXTRA_OUTPUT and a non-exported temporary-file provider, with bounded JPEG decoding and 8 MiB model input limit; adds one-shot MediaProjection after fresh system consent, foreground notification/cancel, 4-second delay, 12-second timeout, one in-memory result, and explicit review before local inference. No internet permission, root, accessibility, or continuous recording. Three new JVM test groups and eight-route regression. CI [49572453965](https://github.com/clawahmed-web/abshdy/actions/runs/49572453965) passed Node 250/252 (0 failures, 2 skipped), backup, Android JVM tests, APK build, no-INTERNET permission and publication. [OCR 49572453982](https://github.com/clawahmed-web/abshdy/actions/runs/49572453982) passed. [C1 preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-662447b93d02) published 49,904,597-byte APK. Physical camera/screen/model validation remains pending. OEM camera, orientation, selected-app capture and cancellation must be checked.

## Inserted PATCH-068-C — camera and static screenshot (CI verified)

Adds six explicit source/task routes for file, system-camera thumbnail, and user-selected saved screenshot with OCR or description. Confirmation is required before local inference; camera preview is low resolution, screenshots are static, not live. The existing 8 MiB/dimension gates and compatible LiteRT-LM vision-model requirement remain. Unexpected/cancelled activity results are rejected. No images/results added to chat history. No new permission or Mark source copied. Four JVM test groups added. CI [49568308473](https://github.com/clawahmed-web/abshdy/actions/runs/49568308473) initially failed because Maven Central returned HTTP 429; retry passed Android JVM tests, APK build, no-INTERNET permission check and release publication. Node 250/252 (2 skipped, 0 failed), backup and [OCR 49568308527](https://github.com/clawahmed-web/abshdy/actions/runs/49568308527) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d732170376bf) published the APK. Device inference remains unverified.

See [PATCH-068-C](patches/PATCH-068-C.md).

## Inserted PATCH-068-B — local Android commands (CI verified)

Adds explicit bilingual local commands for clock/date, battery, app-volume storage, Android settings (general/Wi-Fi/Bluetooth/display/sound) and media volume (0–100%, confirmation plus readback). Commands need no AI model; recognized speech remains an editable draft. Unsupported input, arbitrary intents/URLs, compound commands, and model-generated actions are rejected. Four JUnit test groups added. CI [49565337948](https://github.com/clawahmed-web/abshdy/actions/runs/49565337948) verified 250/252 Node tests (2 skipped, 0 failed), backup, Android JVM tests, APK build and absence of INTERNET permission. [OCR 49565337934](https://github.com/clawahmed-web/abshdy/actions/runs/49565337934) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8669636afb19) published the 49,887,957-byte APK. Physical command tests remain pending.

See [PATCH-068-B](patches/PATCH-068-B.md).

## Inserted PATCH-068-A — Android local voice (CI verified)

Inserted PATCH-068-A adds opt-in Android on-device dictation (Android 12+, installed recognition service/language), review-before-send, and explicit playback of the last reply using installed non-network TTS voices. No Internet permission or hosted provider is added. Four JVM test cases were added. PATCH-068-A CI verified: [49564455141](https://github.com/clawahmed-web/abshdy/actions/runs/49564455141) passed 250/252 Node tests (2 skipped, 0 failures), backup, Android JVM tests, APK build and no-INTERNET-permission check. [OCR 49564455130](https://github.com/clawahmed-web/abshdy/actions/runs/49564455130) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e21f8e8b135e) published the 49,871,525-byte APK; physical on-device speech and airplane-mode verification remain pending.

See [PATCH-068-A](patches/PATCH-068-A.md). Original PATCH-069 remains pending.

Last reviewed: 2026-12-06

## Current checkpoint — original PATCH-068 TripoSR download space

- Windows TripoSR setup reports the official checkpoint size and checks free space before downloading model files. It pins the tested model revision, reuses matching SHA-256 files, and checks space again immediately before the transfer.
- 15/15 focused 3D UI tests, Windows disk and checksum fixtures, and PowerShell syntax checks passed. On the Windows verification host, the downloaded official assets matched the manifest and the plan reported zero bytes to download. [CI 47653223561](https://github.com/clawahmed-web/abshdy/actions/runs/47653223561), [OCR 47653223646](https://github.com/clawahmed-web/abshdy/actions/runs/47653223646), and [Preview preview-d8215f12d8dd](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d8215f12d8dd) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/SHA256SUMS.txt).
- The check covers required TripoSR model assets and a 64 MiB transfer allowance. Other dependencies and optional model downloads have their own space requirements. Next: PATCH-069 routing explanation and override.

## Previous checkpoint — original PATCH-067 graphics reporting

- The local hardware status reports Apple Silicon unified memory, AMD graphics on Windows or Linux, and NVIDIA VRAM. Linux can report AMD's driver-provided memory measurement. Windows identifies the AMD adapter by PCI vendor ID and leaves its memory unmeasured. The Web status shows the matching label.
- 14/14 focused hardware tests and JavaScript syntax checks passed. Fixtures covered Apple Silicon, AMD on Linux and Windows, and NVIDIA preference. A Windows probe on the verification host detected NVIDIA and reported 6 GB of VRAM. [CI 47652616492](https://github.com/clawahmed-web/abshdy/actions/runs/47652616492), [OCR 47652616522](https://github.com/clawahmed-web/abshdy/actions/runs/47652616522), and [Preview preview-bd642646c064](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd642646c064) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/SHA256SUMS.txt).
- Physical Apple and AMD testing, Rosetta hardware identification, and Metal or ROCm inference remain open. The existing TripoSR CUDA checks continue to use NVIDIA measurements. Next: PATCH-068 model download size and disk-space preflight.

## Previous checkpoint — original PATCH-066 automatic local worker routing

- Admin can route a text task to an enrolled local worker automatically. Workers report their current local Ollama models and estimated memory budget. The scheduler uses fresh reports and compatible installed models, then prefers estimated memory fit and a shorter queue. Manual device selection is still available.
- 3/3 focused tests and syntax checks passed. The real worker program announced its inventory, claimed a routed task, and reported completion through the temporary loopback app with a simulated Ollama response. [CI 47651957722](https://github.com/clawahmed-web/abshdy/actions/runs/47651957722), [OCR 47651957747](https://github.com/clawahmed-web/abshdy/actions/runs/47651957747), and [Preview preview-33c52a1c29d3](https://github.com/clawahmed-web/abshdy/releases/tag/preview-33c52a1c29d3) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/SHA256SUMS.txt).
- Real inference across separate enrolled computers and an actual LAN/TLS deployment remain to be verified. Memory fit is an estimate. Next: PATCH-067 Apple, AMD, and unified-memory hardware reporting.

## Previous checkpoint — inserted PATCH-065-R real Windows reconstruction

- Fixed two Windows reconstruction blockers: skip initialization for unused background removal, and create TripoSR's per-image output directory before each reconstruction attempt.
- The [upstream chair image](https://github.com/VAST-AI-Research/TripoSR/blob/107cefdc244c39106fa830359024f6a2f1c78871/examples/chair.png) reconstructed from verified official model weights on Windows with Python 3.12.3 and PyTorch 2.15.0+cpu. The runner measured 94.255 seconds on four CPU threads. The editable mesh had 9,134 vertices and 18,268 colored triangles. Its normalized dimensions were 57.24 × 51.93 × 100.00 mm. Vertex editing and whole-part recoloring passed.
- The closed model exported as STL and 3MF. The printer planner split it on X and Z into three closed pieces for a sample 46.94 × 52.93 × 82.00 mm build volume. Trimesh independently confirmed all STL pieces were closed and fit. The split 3MF contained three build items, millimeter units, and 10,943 color entries.
- The authenticated loopback API returned HTTP 200 with the same 939,293-byte OBJ (SHA-256 `409b920036301f14ca5b2c8473078b86e86f6c9f72a253ae6548e13df85f651d`). Its reported model run took 90.901 seconds on CPU.
- 25/25 focused local tests and JavaScript and PowerShell syntax checks passed. [CI 47651011704](https://github.com/clawahmed-web/abshdy/actions/runs/47651011704), [OCR 47651011683](https://github.com/clawahmed-web/abshdy/actions/runs/47651011683), and [Preview preview-bb0cbf64a7f2](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bb0cbf64a7f2) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/SHA256SUMS.txt).
- This is one public test photo on the Windows verification host. Lenovo and phone performance, desktop slicer import, and physical printing remain to be verified. Next: original PATCH-066 local device routing.

## Previous checkpoint — inserted PATCH-065-Q multi-axis printer fit

- The print planner can preview cuts for a closed part that exceeds the entered build volume on more than one world axis. It checks each resulting part for closure and size before offering Apply. The preview shows cut positions and dimensions. One undo restores the original scene.
- 71/71 focused print, mesh, and UI tests passed. [CI 47649940531](https://github.com/clawahmed-web/abshdy/actions/runs/47649940531), [OCR 47649940410](https://github.com/clawahmed-web/abshdy/actions/runs/47649940410), and [Preview preview-453d3f7e3ad4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-453d3f7e3ad4) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/SHA256SUMS.txt).
- The planner offers up to 12 pieces and can fall back to manual cuts for complex cross-sections. The Windows TripoSR sample, slicer review, and physical printing remain open. Finish the local image reconstruction check, then resume original PATCH-066.

## Previous checkpoint — inserted PATCH-065-P editable reconstruction colors

- The editor imports normalized RGB from colored OBJ vertices, including TripoSR output, into editable per-face colors. The existing surface paint and print export retain those colors. An explicit whole-part color action is undoable.
- 62/62 focused mesh, OBJ, and UI tests and JavaScript syntax checks passed. [CI 47630215740](https://github.com/clawahmed-web/abshdy/actions/runs/47630215740), [OCR 47630215724](https://github.com/clawahmed-web/abshdy/actions/runs/47630215724), and [Preview preview-5b62752e3463](https://github.com/clawahmed-web/abshdy/releases/tag/preview-5b62752e3463) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/SHA256SUMS.txt).
- The official TripoSR checkpoint is downloaded and matches its published SHA-256. The Windows dependency install is still running. The smoke run, slicer review, and physical print are pending. Next: expand printer-fit splitting to multiple world axes.

## Previous checkpoint — inserted PATCH-065-O offline TripoSR setup

- Windows setup caches the DINO encoder configuration for offline TripoSR. Reconstruction and readiness share the same cache. A new optional CPU surface extractor uses a prebuilt wheel, and the setup uses compatible Python packages.
- The Windows-focused suite passed 23/23, including the local readiness endpoint and a missing/present DINO configuration fixture. The setup parser, three path-guard cases, and relevant JavaScript and Python syntax checks passed. [CI 47629336216](https://github.com/clawahmed-web/abshdy/actions/runs/47629336216) passed on attempt 2 after Maven Central returned HTTP 429 to the APK build in attempt 1. [OCR 47629336293](https://github.com/clawahmed-web/abshdy/actions/runs/47629336293) passed.
- [Preview preview-3b562fa5ae58](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3b562fa5ae58) includes [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/SHA256SUMS.txt).
- The Windows verification environment is still downloading the checkpoint and dependencies. Device performance, the Android 3D experience, slicer compatibility, and printing remain unverified. Next: retain reconstructed surface colors in the 3D editor while the local model check runs.

## Previous checkpoint — inserted PATCH-065-N printer fit split preview

- The web editor previews cut planes and the dimensions of every resulting part if a closed mesh exceeds the printer's build volume on one world axis. It measures the actual capped meshes before enabling Apply. One undo restores the source part.
- Focused print, mesh, and UI checks passed 78/78. [CI 47627861377](https://github.com/clawahmed-web/abshdy/actions/runs/47627861377), [OCR 47627861397](https://github.com/clawahmed-web/abshdy/actions/runs/47627861397), and [Preview preview-58f5f9ad996e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-58f5f9ad996e) passed.
- [Source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/SHA256SUMS.txt).
- Automatic planning supports one oversized axis and up to 12 pieces. Complex sections may still require manual cuts. A slicer and a physical print remain unverified. Next: PATCH-065-O will verify a local TripoSR reconstruction and resolve any setup blockers.

## Previous checkpoint — inserted PATCH-065-M CPU-only TripoSR setup (CI and preview passed)

- Added the opt-in Windows `-InstallCpuPyTorch` path. It installs official CPU-only PyTorch/TorchVision only when the isolated environment cannot import PyTorch, checks the import, and leaves any working PyTorch installation intact. The existing GPU route and download confirmation remain.
- The Arabic and English setup guide now shows both GPU setup and an explicit CPU command, with a note that CPU inference can be much slower. Model source and weights remain local and outside Git.
- Focused TripoSR/UI tests passed 13/13 and PowerShell parsing passed. Full Node CI, Android build/offline-permission check, source packaging, and Preview passed in [run 47626188005](https://github.com/clawahmed-web/abshdy/actions/runs/47626188005); OCR passed in [run 47626188040](https://github.com/clawahmed-web/abshdy/actions/runs/47626188040).
- Preview [preview-71975225a6b4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-71975225a6b4) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/SHA256SUMS.txt).
- No PyTorch install, TripoSR weight download, real inference, device test, slicer review, or physical print was run. Next: PATCH-065-N; `main` remains unchanged.

## Current checkpoint — inserted PATCH-065-L printer-bed placement (CI and preview passed)

- Added centered and corner bed-origin choices. The action places only the selected closed part that fits the entered dimensions, preserves its geometry and material, and is undoable and saved with the project.
- Focused mesh/print/UI tests passed 63/63 locally and JavaScript syntax checks passed. Full Node CI [47624946696](https://github.com/clawahmed-web/abshdy/actions/runs/47624946696), OCR [47624946690](https://github.com/clawahmed-web/abshdy/actions/runs/47624946690), Android build, and Preview publishing passed.
- Preview [preview-6fa019f63b9a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-6fa019f63b9a) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-Android-preview.apk), [source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-V120-source.zip), and [SHA-256 sums](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/SHA256SUMS.txt).
- Next: PATCH-065-M will add a local CPU PyTorch setup path for Windows systems without CUDA. TripoSR weights and real inference, browser/device review, slicer validation, and physical printing remain unverified.

## Previous checkpoint — inserted PATCH-065-K apply printer orientation (CI and preview passed)

- The user can apply one fitting 90-degree axis permutation to the selected part and undo it. Focused tests 61/61; CI [47624163783](https://github.com/clawahmed-web/abshdy/actions/runs/47624163783), OCR [47624163778](https://github.com/clawahmed-web/abshdy/actions/runs/47624163778), and preview [preview-9301045b32e8](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9301045b32e8) passed.
- Center, scale, mesh, and colors stay intact; no slicer or physical print was tested.

## Earlier checkpoint — inserted PATCH-065-J orientation suggestions (CI and preview passed)

- The print fit check evaluates all six X/Y/Z axis permutations and lists those that fit the entered bed. Focused tests 8/8; CI [47623269710](https://github.com/clawahmed-web/abshdy/actions/runs/47623269710), OCR [47623269711](https://github.com/clawahmed-web/abshdy/actions/runs/47623269711), and preview [preview-9cd5a23ba349](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9cd5a23ba349) passed.
- The suggestions do not rotate the mesh automatically; they exclude angled rotations, supports, slicer margins, and material settings.

## Earlier checkpoint — inserted PATCH-065-I current-orientation printer fit (CI and preview passed)

- Added optional X/Y/Z printer-bed dimensions in millimeters; focused tests 6/6. CI [47622219478](https://github.com/clawahmed-web/abshdy/actions/runs/47622219478), OCR [47622219467](https://github.com/clawahmed-web/abshdy/actions/runs/47622219467), and preview [preview-7f6f93012128](https://github.com/clawahmed-web/abshdy/releases/tag/preview-7f6f93012128) passed.
- The check only compares current dimensions; it does not rotate or alter the mesh.

## Earlier checkpoint — inserted PATCH-065-H separate STL bundle (CI and preview passed)

- Added a ZIP download with one world-millimeter STL for each valid scene part and a manifest. Focused tests 80/80; CI [47620938069](https://github.com/clawahmed-web/abshdy/actions/runs/47620938069), OCR [47620938222](https://github.com/clawahmed-web/abshdy/actions/runs/47620938222), and preview [preview-68264ed5a4c4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-68264ed5a4c4) passed.
- STL has no colors; 3MF can preserve material colors when supported. No slicer or physical print was tested.

## Earlier checkpoint — inserted PATCH-065-E safe planar hole repair (CI and preview passed)
- Deleting surface triangles preserves per-face color alignment. The editor can cap simple planar holes with triangles oriented to close the boundary; the cap uses the part's base color and the mesh must pass closed-surface validation before it replaces the selected part.
- The repair action is one undoable edit. It rejects curved/non-planar, branching, non-manifold, self-crossing, nested, overlapping, or otherwise complex boundaries, and the bilingual UI explains the limit.
- Focused mesh/editor/print/project/viewer/TripoSR UI tests passed 72/72; JavaScript syntax checks passed. CI [47617250349](https://github.com/clawahmed-web/abshdy/actions/runs/47617250349) passed Node, backup/package, Android APK, and offline-permission checks; OCR [47617250391](https://github.com/clawahmed-web/abshdy/actions/runs/47617250391) passed. Preview [preview-ae6bc907e0de](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ae6bc907e0de) contains APK, source ZIP, and SHA-256 sums.
- Real TripoSR inference, browser/device review, slicer import, and physical printing remain unverified. Main remains unchanged. Next: continue the 3D editor and local image-to-mesh path before OCR/chat.

## Previous checkpoint — inserted PATCH-065-D Boolean solid editing (CI and preview passed)

- The 3D editor now combines two closed parts with union, subtraction, or intersection using their world-space transforms. Each result is validated as a closed editable mesh before the target updates; source surface colors remain, the cutting tool is removed only after success, and the operation is one undo step.
- The local BSP operation is bounded to 10,000 triangles per input. Invalid/open meshes, empty intersections, and over-complex outputs are rejected without changing the scene.
- Focused editor/print/project/viewer/TripoSR UI checks passed 70/70; local syntax checks passed. The full local Windows run had 159/212 passing; 53 failures included loopback tests blocked with EACCES and a dependent vision-benchmark failure. `npm` is unavailable locally; GitHub CI ran the Node suite successfully.
- CI [47615808134](https://github.com/clawahmed-web/abshdy/actions/runs/47615808134) and OCR [47615808113](https://github.com/clawahmed-web/abshdy/actions/runs/47615808113) passed. Preview [preview-4f28a569c030](https://github.com/clawahmed-web/abshdy/releases/tag/preview-4f28a569c030) contains APK, source ZIP, and checksums.
- Browser/device use, TripoSR inference, slicer import, and physical printing remain unverified. Next: close 3D mesh-editing gaps before returning to OCR/chat.


- The local 3D editor now divides one supported closed mesh into 2–12 separately editable, capped parts in one undoable operation. The user chooses the custom cut-plane normal, starting offset, and gap; later cuts are distributed across the remaining extent, and unsafe cut positions are shifted away from vertices.
- Every piece must pass closed-mesh validation before the edit is accepted. Existing face colors stay with their surfaces, caps use the base material color, and each piece exports as its own STL.
- Focused checks passed 65/65. CI [47612847483](https://github.com/clawahmed-web/abshdy/actions/runs/47612847483) passed Node, backup/package, Android build, and offline-permission checks; OCR [47612847507](https://github.com/clawahmed-web/abshdy/actions/runs/47612847507) passed. Preview [preview-251dbd7d8286](https://github.com/clawahmed-web/abshdy/releases/tag/preview-251dbd7d8286) includes APK, source ZIP, and checksums.
- The source must be a supported closed mesh and one operation creates at most 12 parts. Boolean solid operations remain under validation; slicer import, physical printing, browser/device review, and real TripoSR inference remain open. Keep moving 3D first, then OCR, then chat.

## Previous checkpoint — inserted PATCH-065-B arbitrary-angle printable cuts (CI and preview passed)

## Previous checkpoint — inserted PATCH-065-A selected surface coloring (CI and preview passed)

- The 3D editor now paints selected mesh faces, saves their colors in local project files, supports undo/redo, and exports painted faces as per-face materials in OBJ+MTL. STL carries geometry only.
- Focused checks passed 58/58. CI [47610306406](https://github.com/clawahmed-web/abshdy/actions/runs/47610306406) passed Node, backup/package, Android build, and offline-permission checks; OCR [47610306402](https://github.com/clawahmed-web/abshdy/actions/runs/47610306402) passed. Preview [preview-a747a86cca5e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-a747a86cca5e) includes APK, source ZIP, and checksums.
- TripoSR model weights and real inference are still unverified. Browser, slicer, and physical-print review remain open; next work stays focused on direct 3D editing and printable cuts before OCR and chat.

## Previous checkpoint — original PATCH-065 TripoSR low-VRAM startup (CI and preview passed)

- The local inference preflight now selects conservative TripoSR extraction chunks from total CUDA VRAM, then falls back to CPU after out-of-memory retries. A successful run reports actual model-command duration in the UI; the measurement is not persisted.
- Runner checks passed 6/6 and 3D UI checks 11/11 locally. The local API integration check was blocked by Windows loopback EACCES. Final CI [47608918556](https://github.com/clawahmed-web/abshdy/actions/runs/47608918556) passed syntax checks, Node tests (198/200; 2 skipped), backup, Android build/offline-permission, packaging, and preview release; OCR [47608918574](https://github.com/clawahmed-web/abshdy/actions/runs/47608918574) passed. Release [preview-3f740169e3e5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3f740169e3e5) contains APK, source ZIP, and checksums.
- TripoSR model files and inference on the Lenovo have not been verified. Runtime duration is available only after successful inference; peak GPU memory and repeated device measurements remain open. Slicer and physical printing are not verified.

## Previous checkpoint — original PATCH-064 model-fit advisory (CI and preview passed)

## Previous checkpoint — original PATCH-064 model-fit advisory (CI and preview passed)

- The local status API now distinguishes its model-size ceiling based on detected NVIDIA VRAM (80% headroom budget) from an effective-system-RAM estimate (35%). It reports the basis, byte ceiling, reserved headroom, and that the estimate is advisory, then selects the largest already-installed model below that ceiling.
- The focused hardware suite passed 10/10 and syntax checks passed. The local status API integration test could not connect to loopback because Windows returned EACCES. CI [47607164682](https://github.com/clawahmed-web/abshdy/actions/runs/47607164682) passed Node tests, backup verification, Android build, packaging, and preview publishing; OCR [47607164662](https://github.com/clawahmed-web/abshdy/actions/runs/47607164662) passed. Release [preview-0b3af6a1381e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0b3af6a1381e) contains APK, source ZIP, and SHA-256 sums. No local Ollama model or TripoSR inference was run.

## Previous checkpoint — original PATCH-063 RAM and TripoSR VRAM guidance (CI and preview passed; inference remains untested)

- Hardware reporting separates system RAM advice from image-to-3D VRAM readiness. A 4 GB GPU is below TripoSR's approximate 6 GB reference even with 16 GB RAM; 6 GB or more is not a success guarantee.
- The focused 3D/hardware suite passed 80/81 locally; one loopback API call was blocked by Windows EACCES. Hardware/UI passed 18/18. CI [47606237453](https://github.com/clawahmed-web/abshdy/actions/runs/47606237453), OCR [47606237490](https://github.com/clawahmed-web/abshdy/actions/runs/47606237490), and preview [preview-279ce44ca0db](https://github.com/clawahmed-web/abshdy/releases/tag/preview-279ce44ca0db) passed. No target GPU probe or real TripoSR inference was run.

## Previous checkpoint — original PATCH-062 NVIDIA VRAM reporting (CI and preview passed)

- NVIDIA memory parsing converts nvidia-smi MiB to GiB, reports the largest adapter without adding multiple cards, and leaves failed probes unknown. Focused hardware/mesh/print checks passed 44/44.
- CI [47604210290](https://github.com/clawahmed-web/abshdy/actions/runs/47604210290), OCR [47604210237](https://github.com/clawahmed-web/abshdy/actions/runs/47604210237), and release [preview-0e67846708d5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0e67846708d5) passed. The release contains APK, source ZIP, and SHA-256 sums. No target RTX 3060 probe or real inference was run.

## Previous checkpoint — original PATCH-061 container-aware CPU and RAM detection (CI and preview passed)

- Linux hardware reporting applies cgroup v1/v2 CPU and RAM limits, including nested paths; Windows and other platforms use system RAM and visible CPU counts. Model advice uses effective RAM.
- Focused hardware/mesh/print tests passed 42/42; CI [47603703176](https://github.com/clawahmed-web/abshdy/actions/runs/47603703176), OCR [47603703157](https://github.com/clawahmed-web/abshdy/actions/runs/47603703157), and preview [preview-634e91e42906](https://github.com/clawahmed-web/abshdy/releases/tag/preview-634e91e42906) passed. No target-device measurement or TripoSR inference was run.

## Previous checkpoint — original PATCH-060 per-part 3D print inspection (CI and preview passed; slicer review remains)

- Added a selected-part report with world-space X/Y/Z dimensions in millimeters, triangulated face count, closed-surface/winding validation, and approximate volume when the geometry is valid. Open or malformed parts cannot be exported as STL.
- Focused mesh/editor/print tests passed 37/37; app and report-module syntax checks passed. `npm` is unavailable. The full local Node run reported 134/187 passing and 53 failing, including Windows loopback `EACCES` and a dependent vision-benchmark assertion. GitHub Actions [47602543917](https://github.com/clawahmed-web/abshdy/actions/runs/47602543917) and OCR [47602543962](https://github.com/clawahmed-web/abshdy/actions/runs/47602543962) passed. Release [preview-466301e89f1a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-466301e89f1a) includes APK, source ZIP, and checksums.
- Geometry validation does not establish slicer compatibility or a successful physical print. No browser, TripoSR weights/inference, slicer, or printer was used. `main` remains unchanged.

## Previous checkpoint — original PATCH-059 TripoSR Windows setup (CI and preview passed)

- The setup helper prefers Python 3.11/3.10, prepares native build tools in its isolated environment, and builds `torchmcubes` after GPU-enabled PyTorch. Windows C++ Build Tools/Windows SDK requirements and the optional CUDA Toolkit 12+ path are explained.
- Focused mesh/project/TripoSR UI checks passed 49/49, including 10 installer/readiness checks; app syntax and PowerShell parsing passed. GitHub Actions [47600723338](https://github.com/clawahmed-web/abshdy/actions/runs/47600723338) passed Node tests, backup, Android build/offline-permission checks, packaging, and preview publishing; OCR [47600723415](https://github.com/clawahmed-web/abshdy/actions/runs/47600723415) passed.
- Release [preview-1000fe30a259](https://github.com/clawahmed-web/abshdy/releases/tag/preview-1000fe30a259) contains the APK, source ZIP, and SHA-256 sums. No model weights were downloaded or inference run. `main` remains unchanged.

## Previous checkpoint — original PATCH-058 local 3D project save/load (CI and preview passed)

- Added a versioned local JSON project file for editable mesh geometry, part names, materials, embedded texture bytes, transforms, selection, and bounded undo/redo history. Older history is trimmed safely when needed; files larger than 64 MiB or invalid meshes/transforms are rejected.
- The Web Studio has explicit save/open actions. Opening validates the chosen file before confirmation, replaces the current scene only after confirmation, clears temporary photo references, and restores the saved editor history without sending data to a service.
- The focused mesh/project/UI suite passed 48/48. `node --check web/app.js` and `node --check web/mesh-project.js` passed. The full local Node suite is blocked by Windows loopback `EACCES` across existing server integration tests, but GitHub Actions [47599712418](https://github.com/clawahmed-web/abshdy/actions/runs/47599712418) passed Node tests, Android APK build and offline-permission check, and preview packaging; OCR [47599712404](https://github.com/clawahmed-web/abshdy/actions/runs/47599712404) passed.
- Release [preview-f4e287dd29df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-f4e287dd29df) includes the APK, source ZIP, and SHA-256 sums. No browser session was used.
- Real TripoSR image inference, browser interaction, slicer import, and physical printing remain unverified. Main remains unchanged.

## Earlier checkpoint — Original PATCH-056 local model import (focused tests passed; CI/release passed)

- Web Studio accepts a GLB file or an OBJ with an optional MTL; keeps imported parts editable and displays base-color materials. Embedded GLB texture bytes stay attached to the part but are not mapped onto its surface in the preview.
- Focused importer/editor tests passed 39/39 and app/parser syntax checks passed. The original PATCH-056 commit is included in release [preview-d31ed7eeac97](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d31ed7eeac97); CI passed, while local full-suite validation is inconclusive because this managed Windows session denied loopback server tests with `EACCES`.
- The original plan item is partially complete. Real user-file review, embedded texture rendering, complete material appearance, and slicer validation are still open. Main remains unchanged.

## Previous checkpoint — inserted PATCH-057-C TripoSR setup and low-memory runtime (CI and preview passed)

- Added a Windows setup helper that asks before downloading official TripoSR source and pretrained weights into local AppData, keeps model/runtime files outside Git, and can save the paths for the current Windows user. It requires GPU-enabled PyTorch to be installed first.
- Readiness now checks Python, Pillow, PyTorch, CUDA/VRAM, and the upstream CLI imports without running the model or exposing configured paths. CUDA out-of-memory retries use smaller extraction chunks before CPU fallback.
- Focused mesh/UI + TripoSR verification passed 49/49, including a mocked Python/CLI readiness probe; six JavaScript syntax checks and PowerShell parsing passed. The API integration test cannot connect to loopback here (`EACCES`). GitHub Actions [47598242709](https://github.com/clawahmed-web/abshdy/actions/runs/47598242709) and OCR [47598242711](https://github.com/clawahmed-web/abshdy/actions/runs/47598242711) passed. No real image-to-mesh inference has run.
- Inserted PATCH-057-B adds undoable flat color per selected part and paired OBJ+MTL export. Its focused checks passed 41/41. GitHub Actions [47596481716](https://github.com/clawahmed-web/abshdy/actions/runs/47596481716) and OCR [47596481735](https://github.com/clawahmed-web/abshdy/actions/runs/47596481735) passed; release [preview-0ce7736e958f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0ce7736e958f) includes APK, source ZIP, and checksums.
- Inserted PATCH-057-A adds capped X/Y/Z plane cuts and separate closed-mesh-checked STL files per part; CI [47594019993](https://github.com/clawahmed-web/abshdy/actions/runs/47594019993) and OCR [47594019932](https://github.com/clawahmed-web/abshdy/actions/runs/47594019932) passed; release [preview-e9370ee93fda](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e9370ee93fda).
- Remaining work includes real inference on the owner's Lenovo, stronger arbitrary Boolean and semantic separation, per-surface paint/textures, slicer and physical-print validation, and persistent project history. Main remains unchanged.

## Previous checkpoint — original PATCH-057 direct 3D part selection (CI and release passed)

- Added depth-aware part selection and view-plane dragging with camera-rotation compensation; numeric transforms remain available. One undo snapshot is recorded per drag.
- The focused geometry/UI checks passed 34/34. Preview CI [47591611639](https://github.com/clawahmed-web/abshdy/actions/runs/47591611639) and OCR CI [47591611619](https://github.com/clawahmed-web/abshdy/actions/runs/47591611619) passed; release [preview-24e2c7a8d3df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-24e2c7a8d3df) contains the APK, source ZIP, and checksums.
- Manual browser/touch interaction, TripoSR inference, slicer import, and physical print checks remain unverified. Main remains unchanged.

## Previous checkpoint — inserted PATCH-056-A local 3D readiness (CI/release passed)

- Added `GET /api/mesh/status`, which reports whether the configured TripoSR source/model files are present and returns missing setting/file names without exposing paths. Photo upload now starts full local reconstruction when ready; 2.5D relief must be selected explicitly.
- The Web Studio viewport is larger and the canvas buffer follows its actual rendered height. Chat status now distinguishes Ollama offline from no installed model, gives the local `ollama pull qwen2.5:3b` command, and disables send without a selected model.
- Node syntax checks passed. Readiness helper tests passed 2/2 and UI checks passed 5/5. The local API integration test was denied loopback access with `EACCES`, but it passed in GitHub CI. Preview run [47590527271](https://github.com/clawahmed-web/abshdy/actions/runs/47590527271) passed the full Node suite, backup verification, Android build, APK permission check, and release publishing; OCR run [47590527287](https://github.com/clawahmed-web/abshdy/actions/runs/47590527287) passed.
- Release [preview-8eb37e5bb731](https://github.com/clawahmed-web/abshdy/releases/tag/preview-8eb37e5bb731) contains the source ZIP, APK, and checksums. TripoSR is still not configured in the available environment, so full 3D inference, browser/device interaction, and slicer review remain unverified. Main is unchanged.

## Current checkpoint — inserted PATCH-055-A passwordless owner form (CI/release passed)

- First-owner setup no longer has browser-native password requirements. The setup page hides the password field and does not send a password; sign-in requires at least 12 characters. PATCH-054-B server rules remain intact: loopback-only, one account, random hashed credential, one-time recovery code, and normal password-protected sign-in later.
- Focused UI/owner tests passed 3/3 and the full Node suite passed 143/143. GitHub Actions [run 47581574298](https://github.com/clawahmed-web/abshdy/actions/runs/47581574298) passed Node, backup, Android build/tests, offline-permission, and release jobs; OCR run [47581574286](https://github.com/clawahmed-web/abshdy/actions/runs/47581574286) passed. Release [preview-ff49c08853b5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ff49c08853b5) contains the full source ZIP, APK, and checksums.
- Manual browser review remains open. If an owner account was already created, save/use its one-time recovery code to set a sign-in password; setup cannot run again after an account exists.
- Original PATCH-056 follows after this inserted request.

## Previous checkpoint — original PATCH-055 CI/release passed; external viewer review pending

- Added an explicit millimeter-unit comment to OBJ exports and a bilingual Web Studio hint. A separate test reader verified a 10 × 20 × 30 mm asymmetric box retains X/Y/Z order and position, while a second transformed object uses correct one-based face-index offsets.
- Focused mesh/OBJ tests passed 27/27 and the full Node suite passed 143/143. Syntax and CRLF-aware diff checks passed. GitHub Actions [run 47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) passed Node, backup, Android build/tests, offline-permission, and release checks; OCR run [47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) passed.
- Release [preview-bcaa5f686a4f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bcaa5f686a4f) contains the complete source ZIP, APK, and checksums.
- No standalone OBJ viewer was found on PATH or the Start menu; external-app import, browser inspection, and slicer import remain unverified.
- Original PATCH-056 follows. The local owner-setup preview remains running at http://127.0.0.1:8787/ while the owner tests it.

## Previous checkpoint — original PATCH-054 plus inserted PATCH-054-A/B (B CI/release passed; phone review pending)

- Added mouse/touch viewport orbit, two-finger pinch and wheel zoom, a 50–200% slider, arrow-key orbit, `+`/`-` zoom, and Home/reset. Preview zoom changes only the camera projection; geometry, dimensions, history, and export output remain unchanged.
- Inserted PATCH-054-B allows the first owner to be created without entering a password. Setup is still loopback-only and single-use. A random credential is hashed internally, a one-time recovery code is shown to set a password later, and blank-password sign-in remains rejected. The full Node suite passed 142/142 locally and in [GitHub Actions run 47576978216](https://github.com/clawahmed-web/abshdy/actions/runs/47576978216); backup verification, Android tests/build, offline-permission check, and release publishing passed too. OCR run [47576978191](https://github.com/clawahmed-web/abshdy/actions/runs/47576978191) passed.
- Release [preview-028db002f065](https://github.com/clawahmed-web/abshdy/releases/tag/preview-028db002f065) contains the full source ZIP, Android preview APK, and checksums. The APK remains the local-chat app; this owner-setup change is in the web app and server.
- PATCH-054's usual sign-in password field still has show/hide controls. The 12-character requirement remains for passwords entered when creating member accounts, resetting passwords, or changing passwords.
- Full Node suite passed 141/141 on Node 24.22.3; syntax and CRLF-aware diff checks passed. Android unit tests, APK build, and no-Internet-permission verification passed. The first release attempt exposed an artifact-path mismatch, which inserted PATCH-054-A fixed.
- Corrected GitHub Actions [run 47575057102](https://github.com/clawahmed-web/abshdy/actions/runs/47575057102) passed all checks and published the latest APK, full source ZIP, and checksums at [GitHub Releases](https://github.com/clawahmed-web/abshdy/releases/latest).
- Manual browser and HONOR 400 Pro touch/keyboard review remain open while the owner tests. Actual TripoSR quality and slicer validation remain open.

## Previous checkpoint — original PATCH-053 (CI passed; browser review pending)

- Increased the Cylinder to 48 radial segments and added editable X/Z diameter plus Y height fields in millimeters. Controls modify the actual mesh, preserve two caps and topology, and use undo history.
- Focused mesh tests passed 26/26; full Node suite passed 140/140. GitHub Actions [run 47555826399](https://github.com/clawahmed-web/abshdy/actions/runs/47555826399) passed Node, backup, Android build, and offline-permission checks. OCR run [47555826384](https://github.com/clawahmed-web/abshdy/actions/runs/47555826384) also passed.
- Browser/touch layout, actual TripoSR output, and slicer validation remain open.

## Previous checkpoint — original PATCH-052 (CI passed; browser review pending)

- Increased Sphere mesh density to 482 vertices and 960 triangles; added X/Y/Z millimeter diameter controls that modify the actual mesh and exports while preserving a closed surface.
- Focused mesh editor/viewer tests passed 24/24 and full Node suite passed 138/138 on Node 24.22.3. CI [run 47554811963](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963) passed Node, backup verification, Android APK build, and the no-Internet-permission check; artifact [15947905210](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963/artifacts/15947905210) expires 2026-12-12. OCR workflow [47554812024](https://github.com/clawahmed-web/abshdy/actions/runs/47554812024) passed.
- Browser/touch review remains open.

## Previous checkpoint — original PATCH-051 (CI passed; browser review pending)

- Added direct Box width, height, and depth editing in millimeters. The controls modify the underlying mesh, respect the part's existing axis scale, keep its local center and face topology, affect export, and use the existing undo stack.
- Mesh editor/viewer tests passed 22/22 and the full Node suite passed 136/136 on Node 24.22.3; `node --check web/app.js` and CRLF-aware whitespace checks passed. GitHub Actions [run 47553839792](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792) passed Node, backup verification, Android APK build, and the no-Internet-permission check; artifact [15947052019](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792/artifacts/15947052019) expires 2026-12-12. OCR workflow [47553839809](https://github.com/clawahmed-web/abshdy/actions/runs/47553839809) passed.
- Browser and touch review remain open; real model output and slicer validation remain unverified.

## Previous checkpoint — original PATCH-050 (CI passed; security review partial)

- Removed the external-provider settings form and blocked provider activation in the API. Startup migrates old settings by disabling and erasing encrypted provider configuration.
- Regular and streamed chat use only Ollama at literal HTTP loopback addresses (`127.0.0.1` or `::1`); remote endpoints and redirects are rejected. A regression test included a private image and verified no external fetch or stored image bytes.
- Request bodies remain capped at 28 MiB. Two body reads maximum may be active, each with a 30-second absolute receive timeout; excess uploads are rejected with HTTP 429.
- Six focused Node tests and two Python unit tests passed; the full Node integration suite passed 134/134 on Node 24.22.3. Syntax and CRLF-aware whitespace checks passed. GitHub Actions [run 47552137629](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629) passed Node, backup verification, Android APK build, and the no-Internet-permission check; artifact [15945794421](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629/artifacts/15945794421) expires 2026-12-12. OCR workflow [47552137613](https://github.com/clawahmed-web/abshdy/actions/runs/47552137613) also passed.
- PATCH-030 F-2 is resolved and F-3 is partially mitigated. Reverse-proxy setup exposure (F-1), library quota (F-4), plaintext local data (F-5), body parsing before authentication, and image decoder/pixel limits remain open. Original PATCH-051 follows.

## Previous checkpoint — original PATCH-049 (automated checks passed; browser review pending)

- Added a local image thumbnail for chat attachments with descriptive alt text and a keyboard-accessible remove button. Clearing or sending the attachment revokes its temporary browser object URL.
- Added screen-reader live status and an indeterminate progress indicator during OCR/local model processing. FileReader progress reports preparation percentages in 25-point steps. The 3D source image now has a filename-based alt description and announces its local preview/decode status.
- UI wiring/security-header tests verify the preview, remove control, live status, and temporary URL revocation. Full Node suite passed 130/130; `node --check web/app.js` and CRLF-aware whitespace check passed.
- No browser refresh or visual inspection was performed while the owner is using the local 3D test page. Manual keyboard/screen-reader/mobile visual review remains open.

## Original PATCH-047 — explicit image retention and deletion (CI passed)

- The library now states that chat/OCR/3D images are temporary unless users explicitly save them to the local library. The image deletion flow removes the saved binary from active app storage and deletes its metadata.
- Image-specific integration coverage verifies upload/download bytes, metadata does not contain the image, deletion removes the `.bin` file and metadata, and later download returns 404. The focused UI/storage tests passed 2/2; the full Node suite passed 126/126. JavaScript syntax and CRLF-aware whitespace checks passed.
- CI run [47542792925](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925) passed the 126-test Node suite, backup verification, Android debug APK build, and no-Internet-permission check. Artifact [15942191953](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925/artifacts/15942191953) expires 2026-12-12. OCR workflow [47542792912](https://github.com/clawahmed-web/abshdy/actions/runs/47542792912) also passed.
- Chat/OCR/3D default non-retention remains covered by existing tests. This verifies deletion from active app storage, not erasure from filesystem backups or forensic recovery. Original PATCH-048 follows.

## Original PATCH-048 — batch image and local PDF OCR (CI passed; synthetic PDF only)

- Added a separate bilingual batch OCR picker for multiple JPEG/PNG/WebP images and PDFs. It processes files sequentially, shows the current file through an accessible live status, limits each input to 20 MiB and the batch to 10 files or total image/PDF pages, then adds extracted text to the prompt for review.
- Added authenticated `POST /api/ocr/pdf`: local Poppler `pdfinfo` counts pages and `pdftoppm` renders one page at a time (maximum 2,048-pixel edge); each page goes through the existing local Nuqta/Tesseract OCR path. The PDF and rendered images are temporary and removed on success or failure; responses are non-cacheable and nothing is saved automatically. Missing Poppler returns a clear local dependency error.
- Focused PDF validation/integration tests passed 4/4, including real local Poppler rendering, the OCR-process PNG handoff, page-limit enforcement, missing-tool handling, and temp cleanup. Full Node suite passed 130/130 on Node 24.22.3. Syntax and CRLF-aware whitespace checks passed.
- OCR CI run [47545572078](https://github.com/clawahmed-web/abshdy/actions/runs/47545572078) passed with Poppler and Tesseract 5.5.0: both synthetic pages returned the expected English text. Preview run [47545572094](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094) passed Node tests, backup verification, Android debug APK build, and APK no-Internet-permission check; artifact [15943740386](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094/artifacts/15943740386) expires 2026-12-12.
- This two-page synthetic check verifies the PDF rendering/OCR path only; it does not estimate general OCR accuracy. Tesseract is not installed locally. Original PATCH-049 follows.

## Current checkpoint — original PATCH-046 (partial; four synthetic fixtures)

- Expanded the four synthetic printed fixtures into a bilingual evaluation report with per-image CER/WER, exact match, coverage, latency, and separate high-resolution/low-resolution groups. High-resolution printed samples have a 30% CER gate; low-resolution samples are reported without a general accuracy claim.
- Added a Windows-native System.Drawing/GDI+ fixture renderer and `npm run verify:ocr`. Windows generated four distinct PNGs; the Arabic RTL fixture was visually inspected. The focused OCR benchmark tests passed 5/5; the full Node suite passed 125/125. JavaScript syntax and CRLF-aware whitespace checks passed.
- CI run [47541853578](https://github.com/clawahmed-web/abshdy/actions/runs/47541853578) ran real Tesseract 5.5.0 on four synthetic images: exact match 4/4, CER/WER 0, coverage 100%, mean latency 152 ms. This validates only those printed samples; Tesseract is not installed locally and broader image quality remains unverified.
- Preview CI [run 47541853647](https://github.com/clawahmed-web/abshdy/actions/runs/47541853647) passed Node, backup, Android build, and APK no-Internet-permission checks; artifact [15941776820](https://github.com/clawahmed-web/abshdy/actions/runs/47541853647/artifacts/15941776820) expires 2026-12-12.
- Original PATCH-045's CI run [47539867446](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446) passed Node, backup verification, Android build, and APK permission checks; artifact [15940787589](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446/artifacts/15940787589) expires 2026-12-12. Original PATCH-047 follows.

## Current checkpoint — original PATCH-045 (partial)

- Hardened the optional Tesseract adapter checks: generic process failure does not expose stderr; missing Arabic language data, timeout, output overflow, and missing executable return bounded errors; temporary image files are removed on each tested path. Production timeout remains 30 seconds; the internal test option shortens it for deterministic coverage.
- OCR-focused integration tests passed 3/3; the full Node suite passed 123/123. JavaScript syntax and CRLF-aware whitespace checks passed. The suite ran directly with Node 24.22.3 because `npm` is unavailable in this environment.
- Tesseract and its Arabic/English language packs are not installed locally, so local real-engine text quality and throughput remain unverified. The dedicated real OCR workflow now runs on `develop`; see PATCH-046.

## Current checkpoint — original PATCH-044 (partial)

- Added scripts/benchmark-vision.mjs to generate three verified synthetic PNGs, ask known Arabic/English visual questions, and report aggregate accuracy, coverage, failures, and mean latency from a loopback Ollama model. The report omits raw answers and images; non-loopback endpoints are rejected.
- The targeted fixture suite passed 4/4; the full Node suite passed 121/121. Syntax and whitespace checks passed. npm is unavailable in this environment, so Node ran every test/*.test.mjs directly.
- A mock local endpoint supplied the expected answers. Ollama and a real vision model are absent here, so real image-comprehension scores and performance have not been measured. Original PATCH-045 is next.

## Current checkpoint — original PATCH-043 (partial)

- Verified normal and streamed local Ollama requests include the validated image bytes and vision system prompt. A new local integration test also confirms image bytes are absent from saved conversation data.
- Targeted test passed 1/1; full Node suite passed 117/117; syntax and whitespace checks passed. The npm command is unavailable here, so the suite was run directly with Node over every test/*.test.mjs file.
- GitHub Actions [run 47537122882](https://github.com/clawahmed-web/abshdy/actions/runs/47537122882) passed Node, backup, Android APK, and no-Internet-permission checks; artifact [15939134361](https://github.com/clawahmed-web/abshdy/actions/runs/47537122882/artifacts/15939134361) expires 2026-12-12.
- The test uses a loopback mock, not a real vision model. Ollama is not installed in the current test environment; real image descriptions, quality checks, and latency are still unverified. Original PATCH-044 is recorded above.

## Current checkpoint — inserted PATCH-042-A (owner request)

- Raised chat, streaming chat, and OCR image uploads from 8 MiB to 20 MiB, matching the existing 3D reconstruction endpoint. Library files remain at 8 MiB. The picker hint and error message now show the larger limit.
- Exact 20 MiB acceptance and +1 rejection are covered across chat, stream, OCR, and 3D; malformed inputs remain rejected before processing or persistence. Full Node suite passed 116/116.
- GitHub Actions [run 47535555408](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408) passed Node, backup, Android APK, and no-Internet-permission checks; APK artifact [15939317333](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408/artifacts/15939317333) expires 2026-12-12.
- The user should retry the larger image once this build is available. Original numbering is unchanged; original PATCH-043 follows.

## Current checkpoint — original PATCH-042 (verified baseline)

- This records the prior 8 MiB chat/OCR limit and 20 MiB 3D boundary. Its route tests passed before the owner-requested PATCH-042-A update.

## Current checkpoint — original PATCH-041 (partial)

- Extracted a single image validator used for chat, streaming, OCR, and 3D. It checks declared JPEG/PNG/WebP MIME, standard base64, matching signatures, and per-route size limits (8 MiB chat/OCR; 20 MiB 3D).
- Focused tests passed 6/6; full Node suite passed 116/116; syntax and whitespace checks passed. GitHub Actions [run 47533312519](https://github.com/clawahmed-web/abshdy/actions/runs/47533312519) passed Node, backup, Android build, and APK permission checks; artifact [15938386187](https://github.com/clawahmed-web/abshdy/actions/runs/47533312519/artifacts/15938386187) is available. Pixel decoding and broader corruption coverage remain open.
- Original PATCH-042 is next. Geometry-level 3D editing remains the top product priority; the user's active test remains untouched.

## Current checkpoint — original PATCH-040 (partial)

- Added an owner-only approval ledger for locally stored SQL requests. It requires one statically approved `SELECT`, request/approval reasons, a separate approval action, and an unchanged query digest. Pending requests can be cancelled; approval is labeled `approved_not_run` and every endpoint returns `executed: false`.
- SQL and reasons are encrypted at rest; audit records omit content. Full Node suite passed 110/110, with HTTP coverage for the approval/cancel lifecycle and encrypted storage. There is no database driver or query execution yet.
- The dedicated GitHub Actions run 47532552044 was cancelled during a workflow retry. Its descendant PATCH-041 run 47533312519 passed Node, backup, Android build, and APK permission checks, covering this patch's code.
- Original PATCH-041 is next. Geometry-level 3D editing remains the top product priority; the user's active test remains untouched.

## Current checkpoint — original PATCH-039 (partial)

- Added local Arabic/English explanations for common pasted PostgreSQL/MySQL/SQLite plan markers and database error codes. The analyzer has bounded input, returns only fixed text, never echoes the input, and makes no request or database connection. Unknown formats remain unclassified.
- Fixed the missing browser-served SQL review module that prevented its import from loading. Focused tests passed 18/18; full Node suite passed 109/109, including local HTTP checks for both modules. GitHub Actions [run 47531497103](https://github.com/clawahmed-web/abshdy/actions/runs/47531497103) passed after retry, including Android build and APK permission checks; artifact [15938206595](https://github.com/clawahmed-web/abshdy/actions/runs/47531497103/artifacts/15938206595) is available. No live database plans or visual browser QA were used.
- Original PATCH-040 is next. Geometry-level 3D editing remains the top product priority; the user's active test remains untouched.

## Current checkpoint — original PATCH-038 (partial)

- Added owner-only local PostgreSQL/MySQL profiles, limited to exact loopback hosts. Credentials are encrypted at rest with the existing AES-256-GCM key, omitted from responses/audit, and saved profiles reject write mode.
- Full Node suite passed 101/101; JavaScript syntax and whitespace checks passed. GitHub Actions [run 47530445051](https://github.com/clawahmed-web/abshdy/actions/runs/47530445051) passed for the corrected head and produced an Android preview artifact. No real DB connection was made, and the app cannot verify that a named DB user truly has read-only grants. Browser UI inspection was left alone while the user's 3D test is still in progress.
- This was the prior checkpoint before PATCH-039. Geometry-level 3D editing remains the top product priority; the user's active test was untouched.

## Current checkpoint — original PATCH-037 (partial)

- Added a local DBA panel to review one `SELECT` and generate non-executed PostgreSQL/MySQL/SQLite `EXPLAIN` templates. It does not connect to the server or execute SQL; writes, DDL, locks, multiple statements, malformed input, and unsupported dialects are rejected.
- Analyzer tests passed 10/10; full Node suite passed 96/96; syntax and whitespace checks passed. No live database plan or schema-aware validation was run.
- Original PATCH-038 is next. The active 3D test remains untouched; 3D shape editing is still the top product priority.

## Current checkpoint — original PATCH-036 (partial)

- Added a local opt-in harness to test network/host-file isolation, read-only writes, memory limits, timeout, and removal of timed-out containers; it will not download images. Timeout/output-overflow cleanup removes only a generated, validated container name.
- Full Node suite passed 86/86; syntax, JSON, and whitespace checks passed. Running the live harness stopped immediately because Docker is not installed in this shell. No container-isolation claim is made until it passes on a Docker host.
- Original PATCH-037 is next. The current 3D browser test remains untouched; 3D editing remains the main product priority.

## Current checkpoint — original PATCH-035 (partial)

- Added Python Docker plan checks for offline/read-only/container privilege settings, `-I -S`, single-argument source handling, timeout, and bounded output.
- Full Node suite passed 83/83; syntax/whitespace checks passed. Docker is not installed in this shell, so real Python execution and container enforcement remain untested.
- Original PATCH-036 is next. The active 3D test remains untouched; the user's 3D priority is unchanged.

## Current checkpoint — original PATCH-034 (partial)

- Added direct tests for the Docker command plan used by JavaScript execution: offline network, read-only root, dropped capabilities, no privilege escalation, non-root identity, resource caps, bounded timeout/output, and stdin source transport.
- Full Node suite passed 83/83; V1 restore verified 6 files / 11,774 bytes; syntax/whitespace checks passed. Docker is absent here, so runtime isolation and execution remain unverified.
- Original PATCH-035 is next. The user's active 3D test remains untouched and the 3D editing priority is unchanged.

## Current checkpoint — original PATCH-033 (partial)

- The sandbox page now distinguishes generated/written code from execution, requires a separate confirmation for every run, and labels the exit status, stdout, stderr, and local Docker provenance. Arabic and English instructions are included.
- Syntax checks and the full Node suite passed (80/80); the static integration test verifies confirmation happens before the execution API call. Docker is not installed here, so a real container run and browser result display remain unverified.
- Original PATCH-034 is next. The active user 3D test was not opened; geometry-level editing remains the highest product priority.

## Current checkpoint — original PATCH-032 (partial)

- Added a separate DBA / SQL mode that does not assume a database connection. It asks for engine/version and schema, prefers read-only inspection, avoids claiming query execution, and requires careful review for production changes.
- Prompt tests: 8/8; integration confirms the UI's DBA mode reaches the local model with the safety guidance; syntax checks and full Node suite passed (80/80). Actual SQL-answer accuracy against the local model and database examples remains untested.
- Original PATCH-033 is next. The 3D editor remains the top product priority, and the active user test was left untouched.

## Current checkpoint — original PATCH-031 (partial)

- Code mode now directs Abshdy to match the user's language, explain assumptions and steps, avoid claiming unverified execution, and handle production SQL carefully. Five prompt regression tests passed.
- JavaScript syntax checks passed; the full Node suite passed 77/77 using direct `node --test`. The npm executable is missing in this shell. Actual Arabic/English response quality on the local Ollama model still needs review.
- Original PATCH-032 is next. The user's geometry-level 3D editing priority remains active; no part of the user's current 3D test was opened or inspected.

## Current security review — original PATCH-030 (partial)

- Added a manual source-review threat model in [PATCH-030.md](patches/PATCH-030.md), covering web/API, local storage, authentication, uploads, local inference tools, Android, packaging, and remote-worker boundaries.
- PATCH-050 resolves F-2 by removing external inference setup and enforcing loopback Ollama, and partially mitigates F-3 with two concurrent body readers and a 30-second receive timeout. F-1 (reverse-proxy owner setup), F-4 (aggregate library quota), and F-5 (plaintext local data) remain open.
- This is not an independent human review or penetration test. Original PATCH-030 remains partial until independent review and the remaining findings are resolved or explicitly accepted. Do not expose the current server publicly based on this review alone.
- GitHub Actions [run 47520383122](https://github.com/clawahmed-web/abshdy/actions/runs/47520383122) passed at the reviewed `develop` head (`0ce416ac56c897ee7e890e8181fa0b81589b7ab4`): 72/72 Node tests, backup restore, Android tests/build, and APK no-Internet-permission check.
- The user's active 3D test was not inspected. Geometry-level editing remains the highest product priority; original PATCH-051 is next.

## Current checkpoint — inserted PATCH-029-A surface mesh editing (2026-12-05)

- Added a browser operation to extrude a user-selected surface region as new mesh geometry, with a 0.5–100 mm height control measured in world space. This is a shape edit, not a size control.
- The existing editor also adds, removes, duplicates, and places scene parts; edits vertices; sculpts a subdivided surface; deletes selected triangles; and supports undo/redo. Whole-mesh STL validation still blocks open meshes.
- Focused mesh tests passed 17/17; the full Node suite passed 72/72 after allowing existing loopback tests. Syntax checks, whitespace check, and V1 restore drill passed (6 files / 11,774 bytes). A disposable local browser smoke test extruded two triangles on a box by 5 mm and reported the mesh remained closed. GitHub Actions [run 47520070577](https://github.com/clawahmed-web/abshdy/actions/runs/47520070577) passed Node, backup, Android, and APK permission checks.
- This does not implement general boolean union/cut, automatic hole repair, semantic splitting of an AI result, Android mesh editing, actual model inference, or slicer/print validation. Original PATCH-030 remains next; the original 120-patch numbering is unchanged.

## Current checkpoint — original PATCH-029 repository hygiene (2026-12-05)

- Extended Git ignore rules for private credentials, local model weights, databases, logs, and Android output. The package builder now skips the entire local `models/` directory and database files; regression tests cover both Git ignore matching and package exclusion.
- Scanned all 174 commits reachable from local refs for common high-confidence credential signatures; no matching file paths were found. This scan checks known formats and does not prove that every possible secret is absent.
- Local Node suite passed 69/69; JavaScript syntax checks and V1 restore drill passed. GitHub Actions [run 47517914651](https://github.com/clawahmed-web/abshdy/actions/runs/47517914651) passed Node, backup, Android build/unit, and APK permission checks.
- Next original patch: PATCH-030 security review/threat model. The user's priority remains geometry-level 3D editing; robust hole repair, mesh segmentation, and boolean add/cut remain open.

## Current checkpoint — original PATCH-028 owner audit history (2026-12-05)

- Added an owner-only, paginated administration history for rule and file changes, member-account operations, recovery-code rotation, and settings changes. History keeps at most 1,000 events and can be exported as JSON.
- Audit entries contain operation, actor, target type/ID, project scope, and allowlisted settings category only. They omit rule bodies, file names/contents, passwords, recovery codes, and provider keys. Member access is denied; mutation records roll back when the associated save fails.
- Local Node suite passed 68/68; JavaScript syntax checks passed; V1 restore drill restored 6 files / 11,774 bytes and removed its temporary output. GitHub Actions [run 47517371652](https://github.com/clawahmed-web/abshdy/actions/runs/47517371652) passed Node tests, backup restore, Android build/unit tests, and the APK no-Internet-permission check.
- User clarified that 3D editing must change the model's geometry, including adding/removing parts and surface regions, rather than only changing overall size. Current web editor has object controls, per-vertex edits, local sculpt brushes, and face-region deletion; robust repair/fill, mesh segmentation, and boolean add/cut remain open. Prioritize the user's full-shape editing goal next.

## Current checkpoint — inserted PATCH-027-A mesh region editing (2026-12-05)

- Original PATCH-025 makes setup/login sessions expire server-side after eight hours and verifies throttle-window reset. GitHub Actions run 47496410224 passed 51/51 Node tests, backup restore, Android build/unit tests, and the no-Internet-permission check.
- Inserted PATCH-027-A adds drag selection and one-step deletion of multiple visible triangles, with a selection overlay and STL blocking when the deletion opens the mesh. Focused tests passed 14/14 and the full Node suite passed 67/67; syntax, whitespace, and backup restore checks passed. Browser smoke test selected two triangles, visibly highlighted them, deleted the area, then restored it with undo. Fixed the SVG `hidden`-attribute handling that initially suppressed the highlight. GitHub Actions [run 47515819448](https://github.com/clawahmed-web/abshdy/actions/runs/47515819448) passed Node, backup, Android build/unit, and APK permission checks.
- Inserted PATCH-025-A provides part-level scene editing; PATCH-025-B adds direct per-vertex drag and XYZ editing of the underlying mesh. Focused mesh tests passed 8/8; GitHub Actions run 47503370615 passed Node, backup, Android build/unit, and APK permission checks. Browser interaction remains open.
- Inserted PATCH-025-C is on `develop` at `529552056fe9e75a2afa6a79a2b31e6fd69b918f`: refine the mesh, select a visible surface, raise/lower/smooth it, remove one surface triangle, and undo/redo edits. Focused tests passed 12/12; GitHub Actions [run 47508930980](https://github.com/clawahmed-web/abshdy/actions/runs/47508930980) passed the 65/65 Node suite, backup restore, Android build/unit, and APK permission checks. Browser review stopped at local owner setup without entering a credential.
- Original PATCH-026 multi-user accounts are on `develop` at `77b115b994676b550a9334d0c4e6470e69e8d805`; GitHub Actions runs 47503370615 and 47503723280 passed. The local suite passed 60/60 before PATCH-027. `main` remains untouched; account browser QA is open.
- Original PATCH-027 is on `develop` at code commit `13fcd9a3a681e829afce2adc18ffdde81e19496e`: password change, one-time local recovery codes, generic recovery responses, member code issuance, and session revocation. The full suite passed 61/61; GitHub Actions run 47505350062 passed Node, backup, Android build/unit, and permission checks. Browser review remains open.
- The mesh editor now supports part add/remove/placement, vertex edits, local sculpt brushes, and drag-selected surface removal. Deleted areas leave a hole and block STL export. Automatic hole repair, semantic splitting of one generated mesh, boolean cut/union, dense-mesh performance review, and saved project history remain open. TripoSR weights/server are not configured, so no actual AI reconstruction was produced.
- PATCH-024 passed GitHub Actions run 47494709009, including 50/50 Node tests, restore checks, Android build/unit tests, and no-Internet-permission verification. Android artifact 15921699865 expires 2026-12-12.
- The owner tested the relief Site and confirmed it does not meet the full-3D goal: the photo appears as a flat-backed height relief and is not editable as a complete object. The separate local TripoSR route exists, but the local server and model are not configured here, so no real inference has been produced.
- PATCH-022-B keeps the separate 20 MiB 3D upload cap; chat/OCR remain at 8 MiB. PATCH-022-C's private preview renders filled shaded relief faces instead of tangled lines and remains 2.5D.
- PATCH-023 code is on develop at 9a0d4bafa04c520709128e072d00a9ae9c348f6c; Android package artifact [15921409010](https://github.com/clawahmed-web/abshdy/actions/runs/47493936075/artifacts/15921409010) expires 2026-12-12 (SHA-256 adbecdb9d71d565cfa5b6b68eb1e698e33317ad661fc137d2a12b98cda06525b).
- Original PATCH-022 is on develop at commit d70927cb7ae616aa9a87e9b4d8a4e038de1d3835. GitHub Actions [run 47492227731](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731) passed 49/49 Node tests, backup restore, Android unit tests/build, and APK no-Internet-permission verification.
- PATCH-022-B adds the local TripoSR API route with a 20 MiB 3D-only cap, offline model handling, CPU fallback, and a filled/depth-tested OBJ viewer. Chat/OCR remain capped at 8 MiB.
- Inserted PATCH-022-C repaired the private browser relief page: filled shaded faces replace tangled edges, and the preview accepts 20 MiB while processing image pixels locally. Deployment succeeded at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site), with owner-only access retained. It remains a 2.5D relief, not full AI reconstruction.
- The Scrypt regression checks a canonical 16-byte salt and 64-byte digest, correct and incorrect derivation, no plaintext in the store, and valid/invalid login outcomes. The server source uses timingSafeEqual after the equal-length check.
- The local suite passed 49/49 and the V1 restore drill verified 6 files / 11,774 bytes. npm was unavailable in this shell; the equivalent Node commands were used. Loopback tests required approved local execution because the sandbox blocked connections to temporary 127.0.0.1 servers.
- Latest Android package artifact [15920792199](https://github.com/clawahmed-web/abshdy/actions/runs/47492227731/artifacts/15920792199) is a ZIP containing the separate local-chat APK, expires 2026-12-12, and has SHA-256 2e0f3eae5dd3b73860cb007dbb9004fb48b3e5c738b1fa41553e3a0c6997e901. It does not contain the web 3D studio or a bundled model.
- TripoSR remains unverified on the Lenovo Legion RTX 3060 4 GB and HONOR 400 Pro. No real inference, slicer, or physical print has been tested; CPU fallback may be required.
- Next original patch after PATCH-027-A: PATCH-028, audit and hardening of global/project rules and library. Inserted 013-A phone verification and 013-B's 5,000-image handwriting benchmark remain open.

## Earlier checkpoint before Patch 015

- The 013-B document-split hardening is on `develop` at code commit `d5f5294b19795e69f8179f68c13db09dfffa3c75`; `main` remains `18717b21da43a7d922d7f9684b7ae573c0c18f88`. Open PR #1 remains untouched and unmerged.
- GitHub Actions [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557) passed the Node suite (28/28), JavaScript syntax checks, backup restore verification (6 files / 11,774 bytes), Android debug APK build, and the APK no-Internet-permission check.
- APK artifact [15848222288](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557/artifacts/15848222288) is available until 2026-12-11; SHA-256 `b7401cc6d0dc36764d7c42657c022959f13a1d00fee30e5f4cdeba26a732a155`. It is a preview without a bundled model; inference on the owner's phone remains unverified.
- 013-B now requires `documentId` and rejects writer or parent-document overlap across splits. This improves evaluation integrity but does not supply data or constitute the requested 5,000-image run.
- Inserted 013-A phone/model verification and 013-B's 5,000-image held-out benchmark remain open. Source review found no verified no-cost corpus mix covering the Arabic, English-cursive, and prescription targets.
## ChatGPT continuation checkpoint (2026-12-03)

Patch 012 is verified on `chatgpt/patch-012`: 22/22 Node tests and backup restore passed in [GitHub Actions run 47103760633](https://github.com/clawahmed-web/abshdy/actions/runs/47103760633). Corrupted source ranges introduced in Patch 010 were reconstructed using intact Patch 009 code while retaining the available continuation changes. Remote `develop` has not yet been reconciled. Android SDK setup was added after the first build failed; APK and device verification remain pending. Live model/OCR/browser verification remains open.

## Current release state

Current update: develop includes original PATCH-061 with full Node/backup/source-package checks and OCR passing; its Android preview is still completing. Original PATCH-062 tests pass locally and await CI. The last verified preview is [preview-e735e45eda7e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e735e45eda7e). main remains at its original baseline; V120 is incomplete.

**Original PATCH-001 through PATCH-029, inserted PATCH-022-A/B/C plus PATCH-025-A/B/C, PATCH-027-A, and PATCH-029-A are on develop. V120 is not complete.** The only seed available was Abshdy_V1_prototype.zip (7,107 bytes) containing a Python prototype and static files. The archive is preserved in backups/. The remote repository's existing main history remains untouched.

## Verified local environment

- Node.js: 20.18.0.
- npm: 10.8.2.
- Docker, Android SDK/ADB, and Gradle: not found in the execution environment.
- Ollama: not found in the execution environment.
- Android project files were authored but could not be built or run here.
- Repository: https://github.com/clawahmed-web/abshdy. Existing remote main was inspected and preserved at its original baseline. develop was created from that baseline; Patches 001–011 were uploaded one at a time as separate fast-forward commits.
- Remote Patch 001: a4e884c94a151eae0814510596a94d215e22a210. Patch 002: c00defecaeb620dfb212a4095eb7df364966f26d. Patch 003: 94c3b98921815d5ae2d65b6cbc60187c4c30652b. Patches 004–008 are later separate commits on develop. Do not merge to main until a release review.

## Feature status

| Area | Status | Evidence / remaining work |
|---|---|---|
| Responsive website | Implemented, pending browser verification | Arabic/English shell, chat, settings and modules are in web/. |
| Local chat | Partial, mocked and CI-tested | Existing Node adapter targets local Ollama; `npm run verify:ollama` and 31/31 mocked Node tests are available. Real Ollama inference on the owner's Legion remains unverified. |
| Persistent conversations | Implemented, tested | Owner session and restart persistence are tested. Patch 016 adds recovery of a complete interrupted temp snapshot plus concurrent-write integrity checks; CI passed in run 47357005331. |
| Same-owner cross-device sync | Partial, API-tested across two owner sessions | Patch 020 passes its second-session turn test and adds stale-update protection and scroll preservation. Browser QA and multi-user roles remain open. |
| Project chats and shared library | Partial, API-tested | Project chats can retrieve matching messages from earlier chats in the same project. Owner rules can be global or project-specific and are editable/deletable. Files are stored outside Git, downloadable, searchable for text/code, and deletable with local binary cleanup; automatic retrieval scans the 40 newest eligible files and does not extract PDF or office content. Browser review remains open. |
| Context-limit continuation | Implemented, API-tested | Recognizable provider context-limit errors show a bilingual notice and an explicit action to continue in a new chat. The new chat keeps the project and copies the newest 16 messages / 12,000 characters with new IDs; the source remains unchanged. Provider wording and browser QA remain open; image bytes are not copied. |
| Programming and DBA | Partial | Mode-specific prompts exist; there is no database connection or DBA execution. |
| Image understanding/OCR | Partial | Image payload validation is unified across chat, streaming chat, and OCR, including MIME, canonical Base64, byte limit, and file signature checks. Real model OCR, image decoding, and on-device accuracy remain unverified. |
| Image-to-3D | Partial | Photo upload checks local TripoSR file readiness and starts full reconstruction when ready; 2.5D relief is opt-in. The TripoSR model is not configured here, so real inference, device fit, and full-object quality remain unverified. |
| 3D mesh editing/export | Partial | Web editor supports add/delete/duplicate/rename, transforms, vertex/brush edits, face-region remove/extrude, Boolean union/subtract/intersect, simple planar hole repair, arbitrary-plane splitting into up to 12 closed pieces, local project save/load and undo/redo, part/face colors, OBJ+MTL, checked STL, all-parts STL ZIP, and multi-object 3MF. Open/invalid parts block print export. Slicer color behavior, physical printing, real TripoSR output, and Android 3D editing remain unverified. |
| Hardware adaptation | Partial | CPU/RAM/NVIDIA VRAM profiles and advisory memory budgets inform model choice. Automatic routing uses fresh worker inventories and queue load. Real inference across separate devices remains open. |
| Remote jobs/devices | Partial | Encrypted queue, expiring one-use invites, HTTPS enforcement and Ollama worker source exist; multi-device integration/security testing remains. |
| Code sandbox | Partial | Docker runner is disabled by default; Docker/images are unavailable, so execution is untested. |
| Admin/account controls | Partial | Single owner, scrypt password, sessions, appearance, and an eight-failure per-address login limiter; no team roles or account recovery. External inference settings are removed; the limiter is process-local. |
| Local inference privacy | Partially enforced | PATCH-050 rejects external provider setup and non-loopback Ollama URLs, clears legacy provider settings, rejects redirects, and caps in-flight body reads. Broader host security and third-party processes are outside this check. |
| Android app | Partial; CI build verified | Native LiteRT-LM text chat, local transcript/context, image picker, and bounded image validation are implemented. CI built a debug APK and verified no Internet permission. Real model inference/OCR on a physical phone and compatible model availability remain open. |
| Chat streaming | Implemented, CI-tested with mocked Ollama streams | Patch 019 passed 37/37 Node tests and Android build; live inference and browser controls remain unverified. |
| GitHub synchronization | Incremental sync active | develop has separate commits for original Patches 001–013 and inserted work; continue one verified fast-forward patch at a time and preserve main until release review. |
| Cumulative package | Implemented and verified | `npm run package` uses the latest `PATCH-NNN.md` as the checkpoint number, runs integration/syntax checks, excludes secrets/runtime data, embeds a per-file SHA-256 manifest and test report, validates extracted entry sizes/CRCs/hashes, and writes a whole-archive `.sha256` sidecar outside the source tree. Patch 011 checkpoint is available in `../deliverables/`. |

## Patch test results

- Patch 001 — npm test: PASS — 10 tests, 10 passed, 0 failed. node --check passed for server.mjs, web/app.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 002 — npm test: PASS — 11 tests, 11 passed, 0 failed. node --check passed for server.mjs and web/app.js.
- Patch 003 — npm test: PASS — 13 tests, 13 passed, 0 failed. node --check passed for server.mjs, web/app.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 004 — npm test: PASS — 14 tests, 14 passed, 0 failed. node --check passed for server.mjs, web/app.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 005 — npm test: PASS — 15 tests, 15 passed, 0 failed. node --check passed for server.mjs, web/app.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 006 — npm test: PASS — 16 tests, 16 passed, 0 failed. node --check passed for server.mjs, web/app.js, web/service-worker.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 007 — npm test: PASS — 17 tests, 17 passed, 0 failed. node --check passed for server.mjs, web/app.js, web/service-worker.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 008 — npm test: PASS — 18 tests, 18 passed, 0 failed. node --check passed for server.mjs, web/app.js, web/service-worker.js, workers/enroll.mjs, and workers/ollama-worker.mjs.
- Patch 009 — npm test: PASS — 19 tests, 19 passed, 0 failed. Package generation repeated the tests, passed six JavaScript syntax checks, extracted every ZIP item in memory, and verified the per-file manifest hashes and CRCs. The package sidecar and every file hash were independently checked; its V1 backup is byte-for-byte identical to the preserved source. A separate restore drill remains open.
- Patch 010 — npm test: PASS — 20 tests, 20 passed, 0 failed. Added coverage for context-limit signaling, bounded handoff into a new same-project conversation, source preservation, and use of transferred history on the next model request. Six JavaScript syntax checks passed.
- Patch 011 — npm test: PASS — 21 tests, 21 passed, 0 failed. The real backup restore drill restored six files (11,774 bytes) from eight archive entries, compared each file, and removed its temporary folder. Seven JavaScript syntax checks passed.
- The first npm test command used a Windows shell glob that Node 20 did not expand; package.json was corrected to name the test file explicitly before the passing run.
- Not tested: real Ollama inference, real Tesseract OCR or OCR accuracy, Docker execution, browser visual/responsive QA, Android build/device QA, remote HTTPS/TLS behavior, and real multi-device worker operation.

## Patch history

- Patch 001: local-first foundation, docs, and 120-item status ledger. Uploaded to remote develop as a4e884c94a151eae0814510596a94d215e22a210; remote main unchanged.
- Patch 002: conversation rename/search/delete/export. 11 tests pass; uploaded to remote develop as c00defecaeb620dfb212a4095eb7df364966f26d.
- Patch 003: streaming, cancellation, partial persistence, and idempotent retry. 13 tests pass; uploaded as its own commit after Patch 002.
- Patch 004: same-owner multi-session conversation sync. 14 tests pass; uploaded as its own commit after Patch 003. Multi-account isolation remains open.
- Patch 005: project workspaces, same-project chat recall, and global/project rules and file library. 15 tests pass; uploaded as its own commit after Patch 004. Browser review and OCR/document extraction remain open.
- Patch 006: optional local Tesseract OCR, prompt review flow, image validation, timeout, output cap, and temporary-file cleanup. 16 tests pass using a mock engine; Tesseract itself is not installed.
- Patch 007: add/edit/delete for owner library rules and delete for library files with binary cleanup. 17 tests pass; OCR accuracy and browser review remain open.
- Patch 008: per-address login throttling for repeated password failures. 18 tests pass; rate limiting remains process-local.
- Patch 009: cumulative ZIP checkpoint, embedded test report and SHA-256 manifest, full in-memory ZIP entry/hash validation, and whole-archive SHA-256 sidecar. 19 tests pass; the standalone V1 restore drill remains open.
- Patch 010: bilingual context-limit notice and explicit continue-in-new-chat action; keeps the project, copies up to 16 latest messages/12,000 characters, and leaves the original unchanged. 20 tests pass. `patches/DETAILED_PLAN.md` records the detailed scope and acceptance checks for all 120 work items.
- Patch 011: safe V1 backup restore drill with path traversal rejection, byte comparison, and temporary-folder cleanup. 21 tests pass; independent V1 restore now succeeds.

- Patch 012: image upload boundary regression and source repair; 22 Node tests passed.
- Patch 013: real Tesseract Arabic/English fixture verification passed on four synthetic printed samples, all with zero character errors. See `patches/PATCH-013.md`.
- Patch 014: unified MIME, Base64, 8 MiB, and signature validation across regular chat, stream, and OCR; malformed inputs are rejected before model/OCR calls or persistence. See `patches/PATCH-014.md`.
- Inserted patches 013-C through 013-F: local Nuqta OCR, Android local inference/context, and local Android image/OCR/vision preview are recorded in `patches/INSERTED_PATCHES.md`; see each checkpoint for its limited evidence and open device/data checks.
- Patch 013-F code commit `ec7e5ce0354bba64cc4c8bd04dce9f8dcf82de88` passed GitHub Actions run 47162199802; the documentation checkpoint `314e4dcaaa002cb63e38cc95c367b97606600a6e` was the base used for Patch 014.
- Patch 014 commit `2374ed39fe312a107a98132cee8d8a8c1fa48621`: GitHub Actions run 47343486869 passed Node tests, backup verification, Android unit tests/build, and the no-Internet-permission check; the APK artifact expires 2026-12-11. Locally, `node --test` passed 28/28; both JavaScript syntax checks, diff whitespace check, and the V1 restore drill passed.

- Original PATCH-065: conservative TripoSR chunk selection below the approximate 6 GB reference and per-run local inference timing; see [PATCH-065.md](patches/PATCH-065.md). No real inference or peak-memory measurement has run.

## Next work

Continue inserted 3D work before non-3D items. PATCH-065-M will add a local CPU PyTorch installation path for Windows systems without CUDA. Then validate the exports in a slicer and return to the local photo-to-editable-3D path; run TripoSR when its files are installed and verify output quality on the target computer. Verify part splitting, added geometry, colors, slicer setup, and a physical print when available. No slicer, printer, model inference, or target-device run has been completed. Keep original PATCH-066 through PATCH-120 intact; return to OCR and chat after the 3D goals.


G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. Develop [49675952386](https://github.com/clawahmed-web/abshdy/actions/runs/49675952386) passed Node (257 passed, 2 skipped, 0 failed), both Android builds and unified APK publication. Real loopback TLS fixture test 158 passed. [Chromium 49675952389](https://github.com/clawahmed-web/abshdy/actions/runs/49675952389) and [OCR 49675952318](https://github.com/clawahmed-web/abshdy/actions/runs/49675952318) passed. [Unified release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ca827b261fec) includes a 397,259,947-byte APK. Physical handset, live Wikipedia and actual third-party assistant compatibility remain unverified; no automatic ChatGPT app integration.


## PATCH-071 — one-time device invitation lifecycle hardening (candidate)

- Centralize invitation hashing, expiry checks, single-use claiming, and revocation in `lib/device-invites.mjs`. Only SHA-256 hashes are stored; comparisons use constant-time equality.
- Enrollment claims an invite synchronously before its first await, so concurrent requests in one server process cannot both claim it. If persistence fails, the in-memory device and claim are rolled back.
- Add owner-only `POST /api/admin/device-invites/revoke` accepting the raw invite token; it revokes only an active, unused, unexpired invite and persists the change. The raw token is never stored.
- Focused tests cover hash-only storage, exactly-once consumption, 32 concurrent claims, expiry boundary, malformed tokens/records, revocation, and used-invite rejection.
- This remains a candidate until exact-head CI and route-level owner/unauthorized/persistence-failure tests pass. No multi-process transaction guarantee is claimed; deployments must remain single-writer unless storage locking is added.

## PATCH-073 — trusted reverse-proxy and worker URL guard (candidate)

- Do not trust `X-Forwarded-Proto` merely because `ABSHDY_TRUST_PROXY=true`: that setting now trusts loopback peers only. Non-loopback proxies must be listed as exact comma-separated peer IPs.
- Require one unambiguous `X-Forwarded-Proto: https` value from a trusted peer; reject comma-separated chains and untrusted senders.
- Apply one shared worker-server URL policy to enrollment and the worker runtime: remote hosts require HTTPS; HTTP is limited to explicit loopback names/addresses; embedded credentials and URL paths/query/fragments are rejected, and worker-to-server requests refuse redirects to prevent credential/body forwarding.
- Automated unit tests cover proxy allowlists, loopback trust, spoofed forwarded headers, protocol ambiguity, worker HTTP/HTTPS policy, IPv6 loopback, and malformed origins, and redirect rejection before credentials or bodies reach the redirect target.
- Existing TLS bridge integration tests exercise certificate validation with a generated CA fixture. A live reverse-proxy deployment with a publicly trusted certificate remains an operator verification item.


## PATCH-077 — worker heartbeat routing-profile regression (partial)

- Added a scheduler integration assertion that an authenticated heartbeat persists only the normalized routing-profile shape.
- Covers duplicate/invalid model names, invalid model byte counts, bounded capability strings, and removal of unknown profile fields.
- The API-level test does not launch the worker process or prove retry/reconnect after network loss. Worker-process integration remains open.
- Candidate branch: `chatgpt/patch-077-heartbeat-reconnect-tests`; test commit `27606d9872af6178ad325345732955433ac70d63`; note commit `754c09a651cf34459665860bba0258cfe7a3e337`.
- Exact-head CI pending. No physical handset, live Ollama, remote worker, or production TLS deployment is claimed.


## PATCH-077 follow-up — worker heartbeat recovery

- Extracted the worker heartbeat scheduler into `lib/worker-heartbeat.mjs`. It sends immediately, schedules the normal cadence after success, retries transient failures after 5 seconds, prevents overlapping requests, and cancels future attempts on stop.
- Integrated the scheduler into `workers/ollama-worker.mjs`; failed scheduler heartbeats are no longer swallowed until the next fixed 20-second interval.
- Added real loopback HTTP tests using the production `workerFetch` wrapper for a 503-then-success recovery, single-flight behavior when requests are slow, and cancellation of a pending retry.
- This remains a controlled scheduler/HTTP fixture, not a spawned full worker process, a second device, live Ollama, or a physical handset.
- Exact-head CI for this follow-up is pending. Continue PATCH-077 with worker-process lifecycle coverage only if a safe injectable entry point can be added without triggering token-file reads on import; then proceed to PATCH-078.


## PATCH-078 — concurrent worker claim regression (candidate)

- Added a two-request simultaneous authenticated poll assertion: exactly one request receives the queued job and the other observes an empty queue.
- Test-only change; scheduler runtime is unchanged. This covers same-process concurrent HTTP handling only, not multi-process/fleet concurrency, lease expiry, timeout recovery, retries or cancellation.
- Candidate branch: `chatgpt/patch-078-worker-concurrency-tests`; test commit `8d4d13a10c9d9270f6cebba193021c8beba78dd3`.
- Exact-head GitHub Actions is pending. No local test, physical device, live worker or Ollama run is claimed.
- Resume: wait for exact-head CI; then PATCH-079 device-token rotation/revocation coverage.


## PATCH-080 — exact-head CI verified; deployment remains untested (2026-12-23)

- Exact head `ce9983f42243d41ab3066a8cb1de9e779d43b09b`; V120 run [51356914450](https://github.com/clawahmed-web/abshdy/actions/runs/51356914450) passed Node **300 total; 298 passed, 0 failed, 2 skipped**, syntax, backup restore, and source packaging.
- Android preview passed debug/unified APK builds, offline model and permission checks, unified identity/permission/model verification, and artifact uploads. Preview publication was skipped by workflow conditions.
- Nginx checks are static configuration assertions only. Live Nginx, public DNS/certificate, firewall, remote worker, and off-host backup/restore remain unverified.
- PR #23 remains Draft/Open/Unmerged, stacked on PATCH-079 PR #22. Do not mark production deployment complete.


## PATCH-081 — injectable worker runtime (candidate; CI pending)

- Extracted worker polling, heartbeat, local Ollama inference, and result reporting into `lib/worker-runtime.mjs` with injectable network, delay, heartbeat and abort dependencies.
- Kept token-file access and hardware probing inside the CLI-only entrypoint. Importing `workers/ollama-worker.mjs` no longer reads credentials, starts network work, or launches the worker loop.
- Added controlled lifecycle regressions for scheduler failure/retry, job success, local inference failure reporting, heartbeat stop, redirect refusal, invalid server URL rejection before network access, and import safety.
- Candidate branch: `chatgpt/patch-081-worker-process-lifecycle`; exact-head CI pending. This is an in-process injected runtime test, not a spawned OS process, live Ollama, remote worker, second device, or physical handset test.


## PATCH-082 — pre-aborted worker shutdown regression (2026-12-23)

- Fixed the injectable worker runtime so a run whose AbortSignal is already cancelled exits without emitting a misleading online log. It also does not start heartbeat or issue a scheduler poll.
- Added regression coverage for pre-aborted startup and prompt cancellation of the exported worker delay helper.
- This is an in-process cancellation contract only. It does not test process signals on a physical worker, scheduler lease recovery, remote devices, or live Ollama.
- Candidate commit: pending GitHub Actions. Resume by checking the exact-head V120 workflow, then continue the next incomplete security/runtime item without treating hardware QA as complete.


## PATCH-084 — graceful worker process-signal shutdown (candidate; CI pending)

The executable worker now maps SIGINT and SIGTERM to its injected AbortController, allowing the existing runtime cancellation path to stop polling/inference and execute heartbeat cleanup. Signal listeners are removed in a finally block. Added isolated EventEmitter tests for both signals, idempotent cleanup, single abort delivery, and invalid dependency rejection. This is a unit-level signal bridge test: no OS-delivered signal, spawned worker process, live Ollama, remote scheduler, or physical device is claimed. Exact-head V120 CI is pending. Resume by checking this branch's Node, backup/source packaging and Android jobs, then continue worker lease-expiry/recovery coverage.


## PATCH-085 — spawned-process signal integration (candidate; CI pending)

- Added a POSIX-only Node integration test that starts a real child Node process, installs the same SIGINT/SIGTERM bridge used by the worker CLI, sends each operating-system signal, and asserts the child receives AbortSignal cancellation, removes handlers, and exits cleanly.
- Windows skips these two cases because Node's signal emulation there is not equivalent to POSIX delivery. This test exercises OS delivery to a controlled child fixture, not the full worker CLI, Ollama, scheduler, or a physical device.
- Candidate branch `chatgpt/patch-085-os-signal-process-tests`, based on PATCH-084 head `b687b888a1be234fb4ffa29c10dab090cd9b2fef`; test commit `f47db74bd99318670bd0e1a4dbfa7319eaf30441`. Exact-head GitHub Actions not yet confirmed.
- Resume: verify this test in CI; then add lease-expiry/reclaim tests separately. Do not infer multi-process exactly-once execution from process-signal coverage.


## PATCH-086 — worker lease state machine (integration pending)

Added a pure, isolated lease transition module with unique lease IDs, worker ownership, bounded expiry, expired-lease reclaim, stale-owner rejection, and terminal metadata cleanup. Focused tests were added. This is not yet integrated into the HTTP scheduler or worker protocol; production lease recovery is not claimed. Exact-head CI pending. Resume: integrate lease IDs into job claim/result routes and add persistence/concurrency regressions.


## PATCH-088 — HTTP lease expiry regression (candidate; exact-head CI pending)

Added a loopback HTTP test that claims a worker job, waits for its short lease to expire, reclaims it through authenticated polling, verifies a fresh lease ID, rejects the stale result with HTTP 409, and accepts the current lease result. This covers one server process only. Exact-head CI pending; no cross-process atomicity, live Ollama, remote worker, or physical handset is claimed.


## PATCH-089 — worker lease persistence rollback (candidate; exact-head CI pending)

- Added an HTTP integration regression that injects a store-write failure during job claim and verifies the lease transition rolls back to queued on disk and in memory.
- The same test injects a persistence failure during result completion, verifies the current running lease remains intact and no result is committed, then retries successfully with the same lease.
- Exercises the existing serialized single-process store and recovery of its save queue; it does not establish cross-process locking, crash-durable distributed transactions, or exactly-once inference.
- Exact-head Node, backup/source packaging, Android, and Chromium checks are pending. No live Ollama, remote worker, or physical handset is claimed.


## PATCH-090 — worker lease recovery after orderly server restart (candidate; exact-head CI pending)

- Added a loopback HTTP integration test that creates and claims a job, restarts the server against the same data directory, verifies the still-valid lease is not reissued to another poll, then accepts completion using the original lease ID.
- Confirms completed status/result persist and terminal lease metadata is cleared.
- This covers orderly single-process restart only; it does not prove crash/power-loss durability, multi-process coordination, distributed transactions, or exactly-once inference.
- Exact-head Node, backup/source packaging, Android and Chromium CI must pass before verification. No live Ollama, remote worker, or physical handset is claimed.


## PATCH-091 — expired lease reclaim after restart (candidate; exact-head CI pending)

- Added a loopback HTTP regression that claims a job, stops the server, expires the persisted lease while the server is offline, and starts a fresh server against the same data directory.
- Confirms the next authenticated poll reclaims the job with a distinct lease ID, rejects the old worker result with HTTP 409, and accepts completion using the replacement lease.
- The test edits only its isolated temporary fixture store to place expiry deterministically; it does not simulate power loss or prove crash-safe writes.
- Single-process JSON-store behavior only. Multi-process locking, distributed transactions, exactly-once inference, live Ollama, remote worker and physical handset remain unverified.
- Exact-head Node, backup/source packaging, Android and Chromium checks are pending.

## PATCH-092 — single-writer data directory protection (candidate; exact-head CI pending)

- Server startup now atomically acquires `.abshdy-server.lock` inside the resolved data directory before loading the JSON store. A second process using the same directory fails closed with `ABSHDY_DATA_DIRECTORY_LOCKED`.
- The lock contains a random ownership token and diagnostic PID/hostname/start-time metadata. Release verifies the token and completes before the `server.close` callback, so orderly restart callers do not race lock cleanup.
- Tests cover duplicate acquisition, idempotent release, changed-token refusal, and HTTP server startup refusal when another instance already owns the directory.
- Limitation: single-writer protection only. A hard crash can leave a stale lock; it is never stolen automatically. Operator must verify no process is using the directory before manually removing `.abshdy-server.lock`. No multi-writer transaction, network-filesystem guarantee, crash durability, live Ollama, remote worker or physical handset is claimed.
- Exact-head Node, backup/source packaging, Android and Chromium checks pending.


## PATCH-093 — startup lock cleanup regression (candidate; exact-head CI pending)

- Moved synchronous makeApp initialization inside the same try/catch that releases the acquired data-directory lock when startup fails.
- Added an isolated HTTP startup regression: occupy a loopback port, verify startServer fails with EADDRINUSE and removes its lock, then release the port and start successfully using the same directory.
- This validates orderly listen-failure cleanup only. No crash recovery, stale-lock stealing, multi-writer, network-filesystem, live Ollama, remote worker or physical handset guarantee is claimed.
- Exact-head Node, backup/source packaging, Android and Chromium checks pending.


## PATCH-094 — incomplete lock metadata fails closed (candidate)

- Separate lock-directory acquisition from owner metadata persistence. Only EEXIST from atomic directory creation means an existing server lock.
- Preserve an incomplete lock after owner metadata write failure rather than recursively deleting a directory whose ownership may have changed.
- Add fault-injection coverage: metadata write fails, the lock remains, a second acquisition is rejected, and manual cleanup permits a later acquisition.
- Exact-head CI pending. Incomplete locks require operator inspection; no automatic stale-lock recovery or multi-writer guarantee is claimed.

## PATCH-095 — read-only lock inspection (candidate; exact-head CI pending)

Added a read-only inspector for the data-directory lock. It distinguishes absent, incomplete, malformed, invalid, unsafe and structurally valid owner records; never exposes the owner token, probes PID liveness, modifies files, or infers staleness. Filesystem tests cover these states and symlink rejection. Exact-head Node/backup/source packaging/Android/Chromium checks are pending. A valid owner record is not proof of a live process; no automatic stale-lock recovery is claimed. See `patches/PATCH-095.md`.


## PATCH-096 — lock owner record safe-open hardening (candidate; exact-head CI pending)

Hardened read-only lock inspection against owner-record symlink substitution and unbounded metadata reads. The inspector opens the owner record without following a final-component symlink where supported, verifies file identity against lstat and the lock directory identity, and rejects records larger than 16 KiB. Added symlinked-owner and oversized-record regressions. This remains advisory inspection only: no PID liveness inference, lock removal, or automatic recovery.


## PATCH-102 — browser focus and narrow viewport checks
- Added real Chromium keyboard-focus visibility assertion and 280px narrow viewport overflow/screenshot coverage.
- Existing Playwright 1.51.1 CI setup and local loopback model fixture are reused; no external model endpoint is contacted.
- Exact-head CI pending; manual visual review not claimed.

# PATCH-068-G — external AI Hub bridge (approved scope, not implemented)

Purpose: coordinate independent personal assistants on a laptop and Android without requiring the laptop for ordinary local chat.

- G1: capability handshake and explicit pairing/revocation. Default disconnected. Per-device authentication, time-limited consent and encrypted HTTPS transport; do not expose the loopback development server or Ollama. No untrusted endpoint auto-discovery or arbitrary URL routing.
- G2: explicit local assistant adapter protocol for structured task requests and results. Integrate only documented authorized APIs or compatible local MCP tools. Treat assistant messages and tool results as untrusted. No automatic shell execution, unrestricted filesystem access, or remote control.
- G3: capability-specific permissions and visible confirmation for side effects, least-privilege file selection, task timeouts/cancellation, result attribution and local audit history. No private data shared by default.
- G4: Android connected build choice reviewed separately; current offline build keeps no Internet permission. Optional HTTPS LAN/remote mode or supported Bluetooth transport must be explicitly enabled; no paid service or remote Ollama endpoint.
- G5: routing based on declared capabilities, opt-in delegation and return-to-local fallback when laptop unavailable; no claims that a specific third-party assistant supports a protocol without verification.
- G6: test mock adapters, real opt-in laptop assistant, disconnection, revoke, expired credentials, malicious response and permissions. Verify offline regression and actual Android device before acceptance.

Current D3B only stores local assistant profiles. Mark LVIII source is not copied; adapter compatibility must be verified against the user's installed version and license. Owner requests finish UI before memory and continue G in planned order. Original V120 numbering unchanged.

## Owner-approved same-phone and Internet extension

D3C implements manual sharing and external app/browser launch without network permission. G adds an optional connected build with reviewed HTTPS networking, explicit provider consent and no mandatory paid service. ChatGPT app history, session tokens and private memory must not be accessed. An official API adapter, if later approved with separate billing, is separate from the ChatGPT subscription. App integrations should use documented Android intents/APIs with per-action confirmation; any deeper accessibility-based interaction requires separate opt-in, narrow scope, review, and device testing. No silent control or permission bypass. Maintain the offline APK as default.

D4 adds user-controlled sharing/browser/app launch preferences and explicit handoffs only; the optional connected build and documented app adapters remain pending.

G1 now starts with isolated Connected variant and fixed public lookup; peer pairing remains pending G1 follow-up. Offline APK default has no Internet permission. No paid inference or API-key provider added.

G1A: selected Wikipedia article intro and explicit local draft insertion; peer pairing and automated ChatGPT remain pending.

G2: authenticated temporary text-only peer protocol and laptop loopback compatible assistant adapter. No automatic external task execution or third-party credentials; actual device/adapter QA remains required.

G3: explicit confirmed SMS/email drafts, calendar editor and map search through official Android intents, individual grants default off and metadata-only audit; peer revocation in central settings. No arbitrary app UI automation.

G4 supersedes the earlier dual-public-APK distribution at owner request. One user APK, offline-by-default session gate, separate permissions and explicit consent; strict no-INTERNET build is retained only for CI. G5/G6 remain pending.

G5: explicit draft routing based on enabled and available capabilities with local default, per-request consent and reviewed fallback draft on failure. Actual device and integration QA pending G6.

G6 CI verified loopback TLS fixture, Android build and Chromium; physical assistant and device QA open. H1 starts manual local chat transfer; not live synchronization.


G6 CI and unified release verified. Develop [49675952386](https://github.com/clawahmed-web/abshdy/actions/runs/49675952386) passed Node (257 passed, 2 skipped, 0 failed), both Android builds and unified APK publication. Real loopback TLS fixture test 158 passed. [Chromium 49675952389](https://github.com/clawahmed-web/abshdy/actions/runs/49675952389) and [OCR 49675952318](https://github.com/clawahmed-web/abshdy/actions/runs/49675952318) passed. [Unified release](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ca827b261fec) includes a 397,259,947-byte APK. Physical handset, live Wikipedia and actual third-party assistant compatibility remain unverified; no automatic ChatGPT app integration.

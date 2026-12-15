# PATCH-068-G — external AI Hub bridge (approved scope, not implemented)

Purpose: coordinate independent personal assistants on a laptop and Android without requiring the laptop for ordinary local chat.

- G1: capability handshake and explicit pairing/revocation. Default disconnected. Per-device authentication, time-limited consent and encrypted HTTPS transport; do not expose the loopback development server or Ollama. No untrusted endpoint auto-discovery or arbitrary URL routing.
- G2: explicit local assistant adapter protocol for structured task requests and results. Integrate only documented authorized APIs or compatible local MCP tools. Treat assistant messages and tool results as untrusted. No automatic shell execution, unrestricted filesystem access, or remote control.
- G3: capability-specific permissions and visible confirmation for side effects, least-privilege file selection, task timeouts/cancellation, result attribution and local audit history. No private data shared by default.
- G4: Android connected build choice reviewed separately; current offline build keeps no Internet permission. Optional HTTPS LAN/remote mode or supported Bluetooth transport must be explicitly enabled; no paid service or remote Ollama endpoint.
- G5: routing based on declared capabilities, opt-in delegation and return-to-local fallback when laptop unavailable; no claims that a specific third-party assistant supports a protocol without verification.
- G6: test mock adapters, real opt-in laptop assistant, disconnection, revoke, expired credentials, malicious response and permissions. Verify offline regression and actual Android device before acceptance.

Current D3B only stores local assistant profiles. Mark LVIII source is not copied; adapter compatibility must be verified against the user's installed version and license. Owner requests finish UI before memory and continue G in planned order. Original V120 numbering unchanged.

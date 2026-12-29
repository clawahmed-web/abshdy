# PATCH-068-R22 — expand bounded local conversation context

## Gap
The Android chat activity restored up to 40 messages but passed only two complete user/assistant pairs and 1,000 characters into each new local LiteRT-LM conversation. This unnecessarily discarded recent context even when the local model could accept a larger prompt.

## Change
- Increase the active prompt window to the four newest complete user/assistant pairs, capped at 3,000 characters.
- Preserve the existing complete-pair filtering: pending user turns, failed turns, orphan assistant turns and blank content are not supplied as conversation context.
- Add a regression proving the default window keeps the four newest complete pairs, including Arabic text.

## Verification
- Source and focused JVM test changes committed on `chatgpt/patch-068-r22-context-window`.
- Exact-head GitHub Actions must complete before this patch is called CI-verified.
- No Android handset, model inference, memory persistence or external assistant integration test is claimed.

## Remaining gaps
- This is a bounded recent-context improvement, not durable semantic memory or a user-managed memory store.
- Chat history remains limited to the existing local preference persistence and 40-message retention.
- The encrypted .abchat H2 transfer candidate still needs exact-head CI and real device round-trip QA.
- Real peer pairing with BATMAN/Mark remains unverified; protocol fixtures are not product integration.

## Safety
No new permissions, network access, app-control behavior or automatic external routing. Banking, wallet and payment apps remain excluded; no lock/accessibility bypass; unreviewed apps remain fail-closed.

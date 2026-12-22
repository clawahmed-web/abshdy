# PATCH-077 — worker heartbeat routing-profile regression

## Scope
- Extend the authenticated device scheduler integration test to send a heartbeat containing a routing inventory.
- Assert persisted capabilities are bounded to 40 characters and the shared routing-profile normalizer removes duplicate/invalid model names, converts invalid sizes to null, caps the supported shape, and ignores unrecognized fields.
- Assert the accepted profile is stored on the enrolled device before the scheduler claims work.

## Verification
- Exact-head GitHub Actions: pending.
- This is an API-level integration regression. It does not launch the worker process, simulate a dropped network connection, prove heartbeat timer recovery, or test a second physical device.
- No handset, remote worker, live Ollama instance, or production TLS endpoint is claimed.

## Safety
- Device authorization remains Bearer-token based; the test uses a disposable fixture token.
- No app automation, Android accessibility control, banking/wallet/payment app interaction, or device-lock bypass is introduced.
- Unknown applications remain outside automated interaction.

## Resume
- Continue PATCH-077 with worker-process reconnect/heartbeat retry coverage using controlled local HTTP fixtures, then PATCH-078 load/timeout/retry/cancellation tests.

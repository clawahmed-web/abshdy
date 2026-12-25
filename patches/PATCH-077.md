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
# PATCH-077 — worker heartbeat and reconnect recovery

## Scope delivered
- Added scheduler integration coverage for authenticated heartbeat routing-profile persistence and strict routing-profile normalization.
- Extracted a retryable heartbeat scheduler that sends immediately, uses a 20-second success cadence and a 5-second retry delay after transient errors, prevents overlapping sends, and stops cleanly.
- Wired the scheduler into the Ollama worker process without changing device authorization, local Ollama routing, or job execution semantics.
- Added loopback HTTP regression tests using the production redirect-rejecting worker HTTP wrapper.

## Tests added
- Scheduler HTTP 503 followed by 204: verifies retry and recovery.
- Slow HTTP response: verifies no overlapping heartbeat requests.
- Stop after a failed attempt: verifies pending retry cancellation.
- Existing heartbeat persistence test: verifies normalized routing profile is persisted only after authenticated heartbeat.

## Verification
- Previous code head `7251a371ed91c207ea6cad0b5153c38cc85dd106`: GitHub Actions run [51162217856](https://github.com/clawahmed-web/abshdy/actions/runs/51162217856) passed Node tests, backup verification, source packaging, Android debug/unified builds, model integrity, package identity and manifest permission checks.
- Follow-up heartbeat scheduler code has been pushed; its exact-head CI is pending and is not yet claimed as passed.
- The loopback fixture is not a full spawned worker-process test. No live Ollama, remote worker, physical handset, live SAF provider, or production TLS deployment is claimed.

## Safety
- Heartbeats continue to use the enrolled device's Bearer token and the validated server origin.
- Redirects remain rejected; Ollama remains loopback-only.
- No Android accessibility automation, device-lock bypass, or banking/wallet/payment app interaction is introduced. Unknown applications remain fail-closed.

## Resume
- PATCH-077 is partial until a worker-process lifecycle test proves recovery without losing a claimed task.
- Next independent patch: PATCH-078 — multi-worker concurrency, timeout, retry, and cancellation behavior.

# PATCH-082 — pre-aborted worker shutdown

## Change
The injectable worker runtime now avoids logging that a worker is online when its supplied AbortSignal is already aborted. Existing control flow already prevents heartbeat startup and scheduler polling in that state; the log now reflects the actual lifecycle.

## Tests
- A pre-aborted runtime performs zero network requests, starts no heartbeat and returns zero poll/completion counts.
- The abort-aware worker delay resolves promptly when cancellation occurs rather than waiting for its full interval.

## Limits
These are deterministic in-process tests. They do not establish OS signal delivery, scheduler lease recovery, live Ollama, remote worker behavior, or physical Android acceptance.

## Resume
Verify exact-head GitHub Actions, then continue the next incomplete runtime/security item. Do not merge this stacked draft independently of its base chain.

# PATCH-090 — worker lease recovery across server restart

## Changes
- Added a loopback HTTP regression that creates and claims a worker job, stops the server, starts a fresh server against the same data directory, and verifies the persisted running lease remains authoritative.
- Confirms a post-restart poll does not redeliver the still-leased job and that the original authenticated worker can submit its result with the same lease ID.
- Verifies terminal completion is persisted and lease metadata is cleared.

## Verification
- Exact-head GitHub Actions must complete before this patch is marked verified.
- The test uses a local server and the existing single-process JSON store. It tests orderly server restart, not power loss or crash consistency.

## Limitations
- No cross-process concurrent writers, distributed transaction, exactly-once inference, live Ollama, remote worker, or physical handset test is claimed.

## Safety
- No Android permission or app-control behavior changes. Financial apps remain excluded; no lock/accessibility bypass.

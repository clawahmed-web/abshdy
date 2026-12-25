# PATCH-087 — worker lease HTTP integration

## Changes
- Connect the lease state machine to authenticated worker polling and result submission.
- Return a unique lease ID and expiry with every claimed job.
- Reclaim expired leases before selecting queued work.
- Require the current lease ID for both success and failure results; reject missing or stale IDs with HTTP 409.
- Propagate the lease ID through worker runtime; refuse to start inference if a scheduler response omits the lease.
- Restore in-memory job state if claim/completion persistence fails.

## Tests
- Scheduler integration test verifies lease metadata, missing-lease rejection, and successful completion with the matching lease.
- Exact-head GitHub Actions are pending. No local test execution is claimed.

## Limitations
- Store serialization is within one server process. No cross-process locking or transactional guarantee is claimed.
- No live Ollama, remote worker, or physical handset test is claimed.

## Safety
- No Android permission or app-control changes. Financial apps remain excluded; no lock or accessibility bypass.

## Handoff
- Base commit: f7888740610ebb352801fe2474fd853ded8fd64a
- Implementation checkpoint: 8fe7f074db73d7529ba2088c5f235fb34707e843
- Branch: chatgpt/patch-087-lease-http-integration
- Resume: inspect exact-head Actions, then add deterministic expiry/reclaim and persistence-failure integration tests before claiming production readiness.

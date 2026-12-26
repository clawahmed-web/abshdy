# PATCH-091 — expired worker lease reclaim after restart

## Changes
- Added a loopback HTTP regression that claims a job, stops the server, expires the persisted lease in the isolated test store, and starts a fresh server against the same data directory.
- Verifies the next authenticated poll reclaims the job with a new lease ID.
- Verifies the old lease result is rejected with HTTP 409 and the replacement lease can complete the job.
- Confirms terminal job status/result persist and lease metadata is cleared.

## Verification
- Exact-head GitHub Actions are required; no local test execution is claimed.
- The fixture adjusts the temporary JSON store to make expiry deterministic while the server is stopped.

## Limitations
- Orderly single-process restart only. No crash/power-loss durability, cross-process locking, distributed transaction, exactly-once inference, live Ollama, remote worker, or physical handset test is claimed.

## Safety
- No Android permission or app-control changes. Financial apps remain excluded; no lock/accessibility bypass.

# PATCH-088 — HTTP lease expiry and stale-result regression

## Changes
- Add an end-to-end loopback HTTP regression using the production scheduler routes and a short injected lease duration.
- Claim a job, allow its lease to expire, reclaim it through a second authenticated poll, and assert a new lease ID is issued.
- Prove the previous lease cannot submit a result (HTTP 409) while the current lease can complete the same job.
- Reuse the existing isolated temporary data directory and enrolled test worker; no external worker or inference provider is involved.

## Verification
- Exact-head GitHub Actions are pending. The cancelled Node job from PATCH-087 was explicitly re-run; its result must be checked independently.
- The test uses a real loopback HTTP server and deterministic short expiry, not multiple server processes.

## Limitations
- Persistence remains serialized within one server process. This does not establish cross-process locking, durable distributed leases, or exactly-once execution.
- No live Ollama, remote worker, physical handset, or production deployment is claimed.

## Safety
- No Android permissions or app-control behavior changed. Financial apps remain excluded; no lock or accessibility bypass.

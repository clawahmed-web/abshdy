# PATCH-086 — worker job lease state machine (isolated groundwork)

## Change
- Add a pure lease state-transition module for queued/running jobs.
- Claims receive unique lease IDs, worker ownership, and bounded expirations.
- Expired leases can be reclaimed; stale lease IDs cannot finish a reclaimed job.
- Terminal completion clears lease metadata.

## Verification
- Deterministic Node tests cover exclusive claim, unexpired lease protection, expiry/reclaim, stale-owner rejection, valid completion, and invalid inputs.
- This patch is an isolated state-machine primitive and is not yet wired into the HTTP scheduler routes or worker protocol. No production lease-recovery guarantee is claimed.
- Exact-head GitHub Actions must pass before verification is recorded.

## Next
- Integrate lease IDs into `/api/devices/next` and `/api/devices/jobs/:id/result`, persist the lease, and require the lease ID on result submission.
- Add integration tests for expiry/reclaim, stale result rejection, device rotation/revocation interaction, and persistence failure rollback.

## Safety
- No Android permissions or app-control behavior changed. No financial-app automation, lock bypass, accessibility control, or physical-device test is claimed.

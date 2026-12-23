# PATCH-079 — worker device credential rotation

## Scope
- Add an owner-only endpoint to rotate credentials for an active enrolled device.
- Generate a fresh 256-bit random bearer token and persist only its SHA-256 hash.
- Make the previous token unusable immediately after successful persistence.
- Fail queued/running jobs assigned to the device because the old worker session is no longer trusted.
- Roll back the in-memory token hash, last-seen timestamp, and affected job state if persistence fails.

## Verification
- Added integration coverage for successful rotation, old-token rejection, new-token acceptance, and hash-only persistence.
- Exact-head V120 Actions run 51286992758 passed Node tests and Android preview; preview publication was skipped by workflow conditions.
- No physical worker, second device, or live Ollama test is claimed.

## Safety
- Rotation is owner-only and targets an existing active device.
- It does not interact with Android UI, financial apps, device locks, or accessibility services.
- The replacement bearer token is returned once in the authenticated owner response; it is never written to persistent storage.

## Resume
- After exact-head CI passes, continue PATCH-080 deployment/TLS review.
- Review production reverse-proxy trust, secret storage, logs, backup/restore, and operational recovery.

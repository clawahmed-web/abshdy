# PATCH-089 — worker lease persistence rollback

## Changes
- Added route-level fault injection for lease claim persistence failure.
- Verified a failed claim leaves the job queued without lease metadata and a subsequent poll can claim it.
- Added result-completion persistence failure coverage: the original running lease remains valid, no result is committed, and retry succeeds after storage recovery.

## Verification
- Exact-head GitHub Actions have not yet completed. Check Node, backup/source packaging, Android, and Chromium against the final commit.
- The regression uses the existing loopback HTTP server and temporary single-process store.

## Limitations
- No cross-process lock, distributed transaction, crash-durable lease protocol, exactly-once inference, live Ollama, remote worker, or physical handset is tested.

## Safety
- No Android permissions or app-control behavior changed. Financial apps remain excluded; no lock or accessibility bypass.

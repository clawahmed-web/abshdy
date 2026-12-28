# PATCH-097 — exact owner metadata size boundary

## Changes
- Add a deterministic regression proving a structurally valid owner record of exactly 16 KiB remains accepted.
- Pair the exact-boundary case with PATCH-096's existing oversized-record rejection test to protect the inclusive size limit.
- Keep inspection read-only; no lock deletion, PID liveness inference, or automatic recovery is introduced.

## Verification
- Exact-head Node, backup/source packaging, Android and Chromium Actions are required.
- No local test execution is claimed in this run.

## Limitations
- This verifies the byte-size boundary only. It does not simulate all filesystem races, network filesystems, process crashes, or power loss.

## Safety
- No Android permission or app-control changes. Banking, wallet and payment apps remain excluded; no lock/accessibility bypass.

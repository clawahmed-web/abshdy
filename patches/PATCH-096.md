# PATCH-096 — safe lock owner-record inspection

## Changes
- Open owner metadata without following a final-component symlink where the platform supports O_NOFOLLOW.
- Compare opened-file device/inode identity with the prior lstat and revalidate the lock directory identity before parsing.
- Reject owner metadata larger than 16 KiB before reading.
- Add tests for a symlinked owner record and oversized metadata.

## Verification
Exact-head Node, backup/source packaging, Android and Chromium Actions are required. No local execution is claimed.

## Operational boundary
Inspection is read-only and advisory. It does not determine PID liveness, delete locks, or automatically recover stale/incomplete locks. Filesystem identity checks reduce path-substitution risk but do not claim safety guarantees on network filesystems.

## Safety
No Android permissions or app-control behavior changed. Banking, wallet and payment apps remain excluded; no lock or accessibility bypass.

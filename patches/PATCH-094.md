# PATCH-094 — incomplete lock metadata fails closed

## Changes
- Separate atomic lock-directory creation from owner metadata persistence.
- Treat EEXIST only as a lock-directory contention signal; owner-file write errors retain their original error.
- Leave an incomplete lock directory in place after owner metadata write failure rather than recursively deleting a path that may have been replaced.
- Add a fault-injection regression proving that a metadata-write failure blocks a second server acquisition until an operator explicitly inspects and removes the incomplete lock.

## Verification
- Exact-head GitHub Actions required: Node tests, backup/source packaging, Android checks and Chromium.
- The regression is committed but has not been executed locally in this run.

## Operational limitation
- A failed owner metadata write intentionally leaves an incomplete lock and requires operator inspection before manual removal. No automatic stale-lock recovery or multi-writer support is introduced.
- No network-filesystem, power-loss durability, live Ollama, remote worker or physical handset test is claimed.

## Safety
- No Android permission or app-control changes. Financial apps remain excluded; no lock/accessibility bypass.

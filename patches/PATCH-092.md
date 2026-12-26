# PATCH-092 — single-writer data directory protection

## Changes
- Added an exclusive lock directory for the resolved Abshdy data directory before the HTTP server starts.
- A second server process using the same directory fails closed with `ABSHDY_DATA_DIRECTORY_LOCKED`; it does not read or mutate the store.
- Lock ownership is represented by a random token and bounded metadata (PID, hostname, UTC start time). Release removes the lock only when the stored token still matches.
- Server listen failures release the acquired lock. The server close callback runs only after lock release has been attempted, preserving orderly restart behavior.
- Added focused lock ownership/release tests and an HTTP-server integration regression for duplicate process startup.

## Verification
- Exact-head GitHub Actions required. No local execution is claimed.
- CI must run Node tests, backup/source packaging, Android checks and Chromium on the final PR head.

## Limitations and operations
- This is a single-writer guard, not multi-writer coordination or a distributed transaction.
- A hard process crash can leave a stale lock directory. The application intentionally never steals it automatically. An operator must first verify that no Abshdy process is using the data directory, then remove `.abshdy-server.lock` manually before restart.
- PID/hostname metadata is diagnostic, not proof that a process is alive; PIDs can be reused and hostnames can change.
- Network filesystems and cross-host locking semantics are not certified.
- No crash/power-loss durability, live Ollama, remote worker, or physical handset test is claimed.

## Safety
- No Android permissions or app-control behavior changed. Financial apps remain excluded; no lock/accessibility bypass.

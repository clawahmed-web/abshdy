# PATCH-093 — release data-directory lock after startup failure

## Changes
- Keep synchronous makeApp construction inside the same try/catch that releases the acquired single-writer lock if startup fails.
- Add test/data-directory-lock-startup.test.mjs, which occupies a loopback port, expects EADDRINUSE, confirms the lock directory is removed, then releases the port and successfully starts another server using the same data directory.

## Verification
- Exact-head GitHub Actions required: Node tests, backup/source packaging, Android checks and Chromium.
- The test is committed but has not been executed locally in this run.

## Limitations
- This covers orderly startup failure only. A hard crash can still leave a stale lock requiring operator verification and manual cleanup.
- No automatic stale-lock stealing, multi-writer coordination, network-filesystem guarantee, crash/power-loss durability, live Ollama, remote worker or physical handset test is claimed.

## Safety
- No Android permission or app-control changes. Financial apps remain excluded; no lock/accessibility bypass.

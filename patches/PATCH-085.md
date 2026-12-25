# PATCH-085 — spawned-process signal integration

## Change
- Added `test/worker-process-signals.integration.test.mjs`.
- The test starts a real child Node process, installs the production `installWorkerProcessSignalHandlers` bridge, waits for readiness, delivers SIGINT or SIGTERM from the parent, and verifies AbortSignal cancellation, listener cleanup, and clean child exit.
- The test is skipped on Windows because its POSIX signal semantics are not equivalent.

## Verification
- Test source committed at `f47db74bd99318670bd0e1a4dbfa7319eaf30441`; documentation checkpoint commits follow.
- GitHub Actions exact-head status must be checked before marking verified. No local test run is claimed.
- This is a spawned signal-fixture test, not a production worker process, live Ollama, remote scheduler, or physical handset test.

## Next
- Confirm the POSIX child-process tests on GitHub Actions.
- Then address scheduler lease expiry/reclaim with isolated server-side tests; do not claim fleet-wide exactly-once execution.

## Safety
- No Android permission, app-control, accessibility, banking/wallet/payment interaction, or device-lock behavior changed.
- No PR was merged and no protected branch was modified.

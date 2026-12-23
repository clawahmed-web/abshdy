# PATCH-078 — concurrent worker job claim regression

## Scope
- Exercise two simultaneous authenticated polls against the same queued job.
- Assert exactly one poll receives the job payload and the competing poll receives an empty queue response.
- Keep the test on the existing scheduler API integration fixture; no runtime behavior is changed.

## Verification
- The test is part of the V120 Node suite and will be evaluated by exact-head GitHub Actions.
- No local test execution is claimed in this run.
- This covers same-process simultaneous HTTP requests only. Multi-process coordination, worker fleet load, job lease expiry, timeout recovery, retry idempotency, cancellation, and second-device behavior remain open.

## Safety
- Uses the existing enrolled disposable test device and authenticated bearer token.
- No application UI automation, banking/wallet/payment interaction, accessibility service, or lock-screen bypass is involved.

## Resume
- If exact-head CI passes, proceed to PATCH-079 identity rotation/revocation coverage.
- Keep PATCH-078 partial until multi-worker load, timeout, retry, and cancellation semantics are tested.

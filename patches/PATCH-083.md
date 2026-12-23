# PATCH-083 — cancellation during active worker inference

## Change
- Treat an aborted worker runtime as cancellation, not as a local-model failure.
- If shutdown occurs while Ollama inference is in flight, stop processing the claimed job immediately.
- Do not attempt a result POST using an already-aborted signal and do not emit a misleading `Job failed` log.
- Preserve heartbeat shutdown through the runtime's existing `finally` cleanup.

## Regression test
- Simulate a scheduler returning a job, then abort the worker while the local inference request is active.
- Assert the runtime returns with one poll attempt and zero completed jobs.
- Assert no result request is sent, heartbeat shutdown runs once, and no model-failure log is emitted.

## Limits
- This is deterministic in-process cancellation coverage. It does not prove scheduler lease recovery after cancellation, process signal delivery, multi-process job coordination, live Ollama behavior, or a remote worker deployment.
- The scheduler must continue to own lease expiry/recovery semantics; this patch does not add automatic requeue or claim that an interrupted job completed.

## Verification
- Candidate branch: `chatgpt/patch-083-abort-inflight-worker`.
- Exact-head Node, backup/source packaging, and Android CI must complete before this patch is marked verified.
- No merge, release, or APK publication is requested.

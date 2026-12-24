# PATCH-084 — graceful worker process-signal shutdown

## Change
- Added `lib/worker-process-signals.mjs`, a side-effect-free installer that maps SIGINT and SIGTERM to an injected AbortController.
- The worker CLI installs the handlers only when it is executed, passes the signal into `runWorker`, and removes both handlers in `finally`.
- This allows the existing runtime cancellation handling to stop polling/inference and run its heartbeat cleanup path.

## Tests
- Added three Node tests covering SIGINT, SIGTERM, one-shot abort delivery, idempotent cleanup, listener removal, and invalid dependencies.
- Tests use an in-process EventEmitter; they do not deliver real operating-system signals.

## Verification
- Candidate branch: `chatgpt/patch-084-process-signal-shutdown`.
- Exact-head V120 Node, backup/source packaging, and Android CI are pending.
- No spawned worker process, live Ollama, remote scheduler, second device, or physical handset test is claimed.

## Safety and limits
- No Android permission, app-control, accessibility, financial-app, or device-lock behavior changed.
- No scheduler lease recovery or multi-process exactly-once guarantee is added.
- Draft stacked on PATCH-083 PR #27; do not merge independently of its base chain.

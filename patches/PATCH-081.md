# PATCH-081 — injectable worker runtime and lifecycle regression

## Scope
- Extract the enrolled worker's polling, heartbeat, local inference, and result-reporting loop into an injectable runtime module.
- Keep token-file reads, hardware probing, and CLI startup inside the executable entrypoint so importing the worker module is side-effect free.
- Add abort-aware waiting and a stop hook for heartbeat scheduling so the runtime can exit cleanly in a controlled lifecycle test.
- Preserve remote HTTPS validation, loopback Ollama usage, and redirect rejection for every worker/server request.

## Tests added
- Simulate a transient scheduler HTTP failure followed by successful polling and job completion.
- Verify the worker reports local model failures to the scheduler and continues polling.
- Verify heartbeat startup/shutdown and redirect rejection in the injected HTTP path.
- Verify invalid remote HTTP server URLs fail before any network call.
- Import the CLI entrypoint without an enrolled token file and assert it does not start the worker or exit the test process.

## Verification
- Candidate branch: \`chatgpt/patch-081-worker-process-lifecycle\`.
- Exact-head V120 CI is pending. Do not mark this patch verified until Node, backup/source packaging, and Android jobs finish.
- Tests use controlled injected dependencies. They do not launch a separate OS worker process, use a real remote worker, connect to live Ollama, or test a physical Android device.

## Safety and limitations
- Worker bearer tokens remain in memory and are sent only to the validated server origin; redirects are rejected.
- Ollama remains loopback-only. No new network permission, app automation, financial-app interaction, accessibility control, or device-lock bypass is introduced.
- This does not add multi-process scheduler locking or guarantee fleet-wide exactly-once execution.

## Resume
After exact-head CI, inspect the worker runtime diff and update PATCH-077's status to partial/verified as supported by evidence. Continue with the next unfinished worker reliability gap; do not claim full worker-process or multi-device acceptance.

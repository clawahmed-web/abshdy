# Inserted PATCH-068-C1 — full camera and consented one-shot screen capture

Adds full-size camera capture via EXTRA_OUTPUT and a non-exported temporary-file provider, with bounded JPEG decoding and 8 MiB model input limit; adds one-shot MediaProjection after fresh system consent, foreground notification/cancel, 4-second delay, 12-second timeout, one in-memory result, and explicit review before local inference. No internet permission, root, accessibility, or continuous recording. Three new JVM test groups and eight-route regression. CI and physical-device tests pending; OEM camera, orientation, selected-app capture and cancellation must be checked.

## Verification
Source and tests added; Android build and real-device inference not yet run. Camera originals are temporary, downsampled as needed; API 26–27 orientation requires device review. Screen capture is limited to a single frame at up to 1920 pixels on the longest side. No background recording or protected-content bypass. Next: verify C1, then PATCH-068-D interface and avatar. Original PATCH-069 remains pending.

Follow-up review: expiry now discards the screenshot bytes but keeps the terminal state until the activity consumes it; this prevents an indefinite busy state on late return. Added a regression test and explicit nullable system-service checks. CI requeued for the updated commit.

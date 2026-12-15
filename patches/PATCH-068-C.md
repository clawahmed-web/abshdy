# Inserted PATCH-068-C — local camera and static screenshot vision

Adds six explicit source/task routes for file, system-camera thumbnail, and user-selected saved screenshot with OCR or description. Confirmation is required before local inference; camera preview is low resolution, screenshots are static, not live. The existing 8 MiB/dimension gates and compatible LiteRT-LM vision-model requirement remain. Unexpected/cancelled activity results are rejected. No images/results added to chat history. No new permission or Mark source copied. Four JVM test groups added; CI and device verification pending.

## Verification
Source changes and JVM test groups prepared. No local Android SDK/Gradle build or physical device/model inference performed in this session. CI must pass before acceptance.

## Remaining
Test camera, cancellation, screenshots and vision inference on phone. The delegated camera returns a thumbnail; use a saved full-resolution image for detailed OCR. No MediaProjection/live screen capture, background monitoring, or automatic screen actions. A future explicit one-shot MediaProjection flow would need separate consent, foreground service and cleanup testing. Next: PATCH-068-D interface/avatar after verification. Original PATCH-069 remains pending.

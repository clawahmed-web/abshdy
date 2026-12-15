# Inserted PATCH-068-C — local camera and static screenshot vision

Adds six explicit source/task routes for file, system-camera thumbnail, and user-selected saved screenshot with OCR or description. Confirmation is required before local inference; camera preview is low resolution, screenshots are static, not live. The existing 8 MiB/dimension gates and compatible LiteRT-LM vision-model requirement remain. Unexpected/cancelled activity results are rejected. No images/results added to chat history. No new permission or Mark source copied. Four JVM test groups added. CI [49568308473](https://github.com/clawahmed-web/abshdy/actions/runs/49568308473) initially failed because Maven Central returned HTTP 429; retry passed Android JVM tests, APK build, no-INTERNET permission check and release publication. Node 250/252 (2 skipped, 0 failed), backup and [OCR 49568308527](https://github.com/clawahmed-web/abshdy/actions/runs/49568308527) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d732170376bf) published the APK. Device inference remains unverified.

## Verification
CI [49568308473](https://github.com/clawahmed-web/abshdy/actions/runs/49568308473) initially failed because Maven Central returned HTTP 429; retry passed Android JVM tests, APK build, no-INTERNET permission check and release publication. Node 250/252 (2 skipped, 0 failed), backup and [OCR 49568308527](https://github.com/clawahmed-web/abshdy/actions/runs/49568308527) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d732170376bf) published the APK. Device inference remains unverified.

Original submission before CI:
Source changes and JVM test groups prepared. No local Android SDK/Gradle build or physical device/model inference performed in this session. CI must pass before acceptance.

## Remaining
Test camera, cancellation, screenshots and vision inference on phone. The delegated camera returns a thumbnail; use a saved full-resolution image for detailed OCR. No MediaProjection/live screen capture, background monitoring, or automatic screen actions. A future explicit one-shot MediaProjection flow would need separate consent, foreground service and cleanup testing. Next: PATCH-068-D interface/avatar after verification. Original PATCH-069 remains pending.

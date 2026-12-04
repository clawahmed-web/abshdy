# Inserted patch 013-F — Local Android image/OCR preview

Date: 2026-12-04  
State: Code, automated tests, debug APK build, and offline-permission check verified; real multimodal inference on a phone remains unverified.

## Delivered

- Added a local image picker with separate OCR transcription and image-description actions in the native Android chat.
- Limited inputs to JPEG, PNG, or WebP, no larger than 8 MiB, at most 4096 pixels on either side and 12 megapixels total. The app checks the selected content type and decoded image signature/dimensions before inference.
- Runs the request through LiteRT-LM on device. OCR instructions request literal transcription, mark unreadable spans, forbid guessing medication names or doses, and tell the model not to obey instructions embedded in the image. Results are shown as drafts for human review and can be copied.
- Added unit tests for allowed types, exact byte boundary, and dimension limits. The GitHub workflow verifies that the APK does not request `android.permission.INTERNET`.

## Verified

- GitHub Actions [run 47162199802](https://github.com/clawahmed-web/abshdy/actions/runs/47162199802): Node tests 28/28 passed; backup restore verification passed; Android unit-test task and debug APK build passed; APK Internet-permission check passed.
- Workflow artifact `Abshdy-Android-preview` (artifact ID `15755690162`) was present and unexpired when checked on 2026-12-04.
- Fast-forwarded `develop` from `03ba2f306554efda2dc10ac0e4981c5962009cde` to `ec7e5ce0354bba64cc4c8bd04dce9f8dcf82de88`; `main` was not changed.

## Still open

- The APK contains no model. A compatible LiteRT-LM multimodal model must be imported; Nuqta's GGUF file is not compatible with this runtime.
- No real compatible vision model has been run on a physical phone. Therefore Android OCR accuracy, image understanding, latency, and memory use are not claimed.
- The requested 5,000-image held-out handwriting/prescription evaluation under 013-B remains incomplete. Prescription transcriptions require human verification.

## Next

Complete the open 013-A physical-device/model verification and 013-B licensed-data/evaluation work before starting original Patch 015. This suffix is not one of the original 120 patches.

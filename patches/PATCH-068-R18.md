# PATCH-068-R18 — clarify model and offline voice setup

## Changes
- The recommended Qwen3-4B setup dialog now reports the pinned expected file size, minimum free-space guidance, and exact SHA-256 value.
- It reports Arabic and English offline TTS availability independently using the device's currently installed offline voices. It explicitly states that speech voices are supplied by Android and are not bundled with the text model.
- The guide clarifies that this model is text-only (no images/OCR), local inference does not upload chat content, and runtime memory/speed vary by device.
- Added JVM tests for both mixed voice availability and the case where neither offline voice is installed.

## Verification
- PATCH-068-R17 exact-head CI [50687893417](https://github.com/clawahmed-web/abshdy/actions/runs/50687893417) passed Node/policy/backup/package, Android debug+unified builds and both emulator UI smoke jobs.
- R18 changed Kotlin source and JVM tests; exact-head CI is pending. No new test result is claimed yet.

## Limitations
- Voice availability is a device-reported capability, not an acoustic quality test.
- Physical ARM64 performance, microphone, Android speech voice installation, and live SAF provider import remain unverified.
- Candidate branch only; no merge to develop/main and no release promotion.

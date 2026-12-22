# PATCH-068-R18 — clarify model and offline voice setup

## Changes
- The recommended Qwen3-4B setup dialog reports the pinned expected file size, minimum free-space guidance, and exact SHA-256 value.
- It reports Arabic and English offline TTS availability independently using the device's currently installed offline voices. Speech voices are supplied by Android and are not bundled with the text model.
- The guide clarifies that this model is text-only (no images/OCR), local inference does not upload chat content, and runtime memory/speed vary by device.
- Added JVM tests for mixed voice availability and the case where neither offline voice is installed.

## Verification
- Exact-head run [50714762779](https://github.com/clawahmed-web/abshdy/actions/runs/50714762779) completed successfully.
- Node/policy/backup/source packaging passed.
- Android debug and unified APK builds, JVM tests, model checks, and package/permission checks passed.
- Both emulator UI smoke jobs passed: strict-offline and unified.
- The earlier failure-evidence artifact belongs to an earlier failed attempt; the successful rerun supersedes it.

## Limitations
- Voice availability is a device-reported capability, not an acoustic quality test.
- Physical ARM64 performance, microphone, Android speech voice installation, and live SAF provider import remain unverified.
- Candidate branch only; no merge to develop/main and no release promotion.

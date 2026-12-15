# Inserted PATCH-068-A — Android offline voice foundation

Inserted PATCH-068-A adds opt-in Android on-device dictation (Android 12+, installed recognition service/language), review-before-send, and explicit playback of the last reply using installed non-network TTS voices. No Internet permission or hosted provider is added. Four JVM test cases are added; Android build, full npm tests and physical speech tests are pending verification.

- Speech starts only after explicit tap and microphone permission; unsupported devices report an error rather than use cloud recognition.
- Arabic (Egypt) and English dictation; recognition results are editable drafts, never automatically sent.
- Read and stop controls; select only TTS voices advertised as non-network and installed. Stop voice on backgrounding, generation and destruction.
- The Android speech service is device-dependent; the app does not ship voice models. Offline voice availability and the OS service's actual network behavior must be verified on the physical phone in airplane mode.
- No Mark LVIII code copied. Original local-only policy and 120-patch numbering preserved.

## Verification

PATCH-068-A CI verified: [49564455141](https://github.com/clawahmed-web/abshdy/actions/runs/49564455141) passed 250/252 Node tests (2 skipped, 0 failures), backup, Android JVM tests, APK build and no-INTERNET-permission check. [OCR 49564455130](https://github.com/clawahmed-web/abshdy/actions/runs/49564455130) passed. [Preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e21f8e8b135e) published the 49,871,525-byte APK; physical on-device speech and airplane-mode verification remain pending.

Original submission (before CI):
Four LocalSpeechPolicy JUnit cases added (language, chunks, surrogate pairs, blank). No Android SDK/Gradle or repository clone available in this execution environment. CI is configured to run npm test, Android JVM tests/build and verify the APK has no INTERNET permission. No successful run or new APK claimed yet.

## Next
Verify CI and physical Android speech, then design local-first assistant actions and an explicitly approved isolated network-enabled variant if desired; original PATCH-069 remains next in the original plan.

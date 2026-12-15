# Inserted PATCH-068-D — Android UI and interactive character

Adds a compact native Android header and collapsible tool panel; original vector robot, orb and fox characters, four accents, editable display name and optional motion persisted locally. Listening uses recognizer callbacks, speaking uses TTS utterance callbacks (stale utterances ignored), thinking tracks text/image inference and working tracks other busy operations. Animation pauses offscreen and respects disabled system animations. Four JVM policy test groups cover state priority, profile defaults/limits, and stale speech events. No extra permissions or third-party assets. D CI [49575517088](https://github.com/clawahmed-web/abshdy/actions/runs/49575517088) failed initially due Maven Central HTTP 429; retry passed Android unit tests, APK build, no-INTERNET permission and publishing. Node 250/252 (2 skipped, 0 failures), backup and [OCR 49575516928](https://github.com/clawahmed-web/abshdy/actions/runs/49575516928) passed. [D preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-afd60d87aabf) published 49,920,981-byte APK. Physical layout and audio animation remain unverified.

## Verification
D CI [49575517088](https://github.com/clawahmed-web/abshdy/actions/runs/49575517088) failed initially due Maven Central HTTP 429; retry passed Android unit tests, APK build, no-INTERNET permission and publishing. Node 250/252 (2 skipped, 0 failures), backup and [OCR 49575516928](https://github.com/clawahmed-web/abshdy/actions/runs/49575516928) passed. [D preview](https://github.com/clawahmed-web/abshdy/releases/tag/preview-afd60d87aabf) published 49,920,981-byte APK. Physical layout and audio animation remain unverified.

Original submission before CI:
Code and regression tests prepared; CI must compile Android and run JVM/Node checks. Actual phone layout, animation, microphone and TTS callbacks not yet tested on-device. This is a 2D vector character, not a 3D model or phoneme-synced lip animation.

## Next
Verify D CI and device behavior, then PATCH-068-D1 interface polish per owner request before advanced local memory. Original PATCH-069 remains next in original numbering.

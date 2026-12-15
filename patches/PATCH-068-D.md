# Inserted PATCH-068-D — Android UI and interactive character

Adds a compact native Android header and collapsible tool panel; original vector robot, orb and fox characters, four accents, editable display name and optional motion persisted locally. Listening uses recognizer callbacks, speaking uses TTS utterance callbacks (stale utterances ignored), thinking tracks text/image inference and working tracks other busy operations. Animation pauses offscreen and respects disabled system animations. Four JVM policy test groups cover state priority, profile defaults/limits, and stale speech events. No extra permissions or third-party assets. CI and visual/device validation pending.

## Verification
Code and regression tests prepared; CI must compile Android and run JVM/Node checks. Actual phone layout, animation, microphone and TTS callbacks not yet tested on-device. This is a 2D vector character, not a 3D model or phoneme-synced lip animation.

## Next
Verify D CI and device behavior, then PATCH-068-E advanced local memory. Original PATCH-069 remains next in original numbering.

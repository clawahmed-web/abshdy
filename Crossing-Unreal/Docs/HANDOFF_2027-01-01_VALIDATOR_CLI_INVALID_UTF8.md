# Crossing validator CLI — invalid UTF-8 graph regression

Branch: `work/crossing-cli-invalid-utf8-regression-20270101`
Base: `work/crossing-cli-malformed-json-regression-20270101` at `6ac437f0b5dc609bbf21c4a60221aeac562c6b82`

## Change
Added a negative CLI regression that writes invalid UTF-8 bytes to `Design/ChapterGraph.json`. It requires exit code 1, empty stdout, a concise `Crossing validation failed:` stderr prefix, and no traceback.

## Verification
- Test commit: `f98acf171f6c71a089ce1852a57be28212afe9a1`.
- Exact full `Crossing-Unreal/Tools` suite has not been run from a real repository checkout.
- No nested GitHub Actions workflow is available for this project path. No Unreal Build/PIE, playable level, EXE or APK is claimed.

## Scope
No story, dialogue, choice, campaign event, location or asset content changed. All changes remain inside `Crossing-Unreal/`.

## Resume
Run the focused CLI test and then the complete Tools unittest suite from a real checkout. Verify the positive 69-location gate and retain the user-authored narrative unchanged.

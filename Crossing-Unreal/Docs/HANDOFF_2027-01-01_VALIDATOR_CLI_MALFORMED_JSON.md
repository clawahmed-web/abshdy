# Crossing validator CLI — malformed JSON failure regression

Branch: `work/crossing-cli-malformed-json-regression-20270101`
Base: `work/crossing-cli-failure-regression-20270101` at `3e68a67d7195aa2a7e315c826de8ad109ad2b369`

## Change
Added a negative CLI test using syntactically malformed ChapterGraph JSON. It requires exit code 1, empty stdout, a concise `Crossing validation failed:` stderr prefix and no traceback.

## Verification
- Test commit: `85008b501c17eaea512d4f8796b3670078282500`.
- Portability correction commit: `9e1ba608ce76a17d2b441d610ff3cf12558801cf`.
- The new malformed-input case passed in an isolated harness using the fetched CLI runner and validator logic: exit 1, no stdout, concise error, no traceback.
- This is one focused test in an isolated harness, not a full repository checkout or full Tools suite. No Unreal Build/PIE, playable level, EXE or APK is claimed.

## Scope
No story, dialogue, choices, campaign events, locations or assets changed. All changes remain inside `Crossing-Unreal/`.

## Resume
Run the complete `Crossing-Unreal/Tools` Python unittest suite from a real checkout and run the positive CLI gate against the checked-in ChapterGraph and WORLD_PLAN. Keep user-authored narrative data unchanged.

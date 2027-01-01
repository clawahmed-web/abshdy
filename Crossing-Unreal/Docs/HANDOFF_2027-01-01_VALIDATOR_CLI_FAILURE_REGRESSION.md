# Crossing — Validator CLI failure-path handoff

Branch: `work/crossing-cli-failure-regression-20270101`
Base CLI regression branch: `work/crossing-cli-regression-test-20270101`
Base HEAD: `2036ab2e33756bb555022fc44ec5597a2f328f12`

## Change
Added a negative regression to `Tools/test_run_story_world_validation.py`. It creates a temporary project layout containing the CLI, validator and ChapterGraph but intentionally omits `Docs/WORLD_PLAN.md`. The CLI must:
- return exit code 1;
- emit no stdout;
- emit a concise `Crossing validation failed:` message to stderr;
- avoid an unhandled traceback.

No narrative content or story data was changed.

## Verification
- New negative test passed in an isolated Python harness populated with the exact CLI, validator and test source from this branch.
- This is one focused test, not a full Git checkout or complete combined test suite.
- No GitHub Actions run is available for the nested `Crossing-Unreal` workflow path.
- No Unreal Build/PIE, playable level, Windows EXE or Android APK is claimed.

## Commits
- Test: `5b87e9498d04e8203fe7a6642e54ee265df61b44`
- Progress: recorded in `Crossing-Unreal/PROGRESS.md`.

## Resume
A real repository checkout is still required to run `python -m unittest discover -s Crossing-Unreal/Tools -p 'test_*.py' -v` against the entire tool suite and the CLI against the real checked-out graph/world-plan data. Then proceed to Opening Demo only after that gate passes. Preserve the user's authorship: do not invent story scenes, dialogue, or events. Keep all changes inside `Crossing-Unreal/`.


## Follow-up — duplicate graph key failure regression
- Added a second negative CLI test for duplicate keys in `ChapterGraph.json`.
- Test and subprocess isolation commits: `cc8a891a51e91a12ad54b5d009b060d0e4ba7629`, `60f0d1ebf06c3851c19252b855105ddcef4ecd53`.
- Two negative tests passed in an isolated harness. The full Tools suite and positive 69-location test remain unrun in that harness.
- `python -S` is used for the child CLI process to prevent site startup hooks from polluting stderr assertions.

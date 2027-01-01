# Crossing handoff — non-standard JSON CLI regression

Date: 2027-01-01
Scope: Crossing-Unreal/ only
Branch: work/crossing-cli-nonstandard-json-regression-20270101
Base: 6ac437f0b5dc609bbf21c4a60221aeac562c6b82
Test commit: 23a7dad970735781e6bb86d8faffa0ee9bf4985d

## Change
Added a standalone CLI regression using a ChapterGraph payload containing the non-standard JSON numeric constant NaN. The CLI must return 1, emit no stdout, include the concise validation error on stderr, and avoid a traceback. No narrative, dialogue, scene, or campaign data changed.

## Verification
Run the focused Python test with `python -S -m unittest Crossing-Unreal/Tools/test_run_story_world_validation.py` from the repository root, or execute the file directly. The nested workflow discovery limitation remains; no GitHub Actions, Unreal build/PIE, playable level, EXE, or APK is claimed until evidence exists.

## Resume
Run the complete Crossing Python tool/test suite where available, then resume the opening-demo technical work without authoring story scenes or dialogue. Unreal Engine availability and visual playtest remain unverified.
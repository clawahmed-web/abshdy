# Crossing opening-data validation handoff — 2026-12-29

Base branch: `crossing-unreal`
Base SHA: `70387315b9615add0a19016f85e8e5a3ed7d13ce`
Work branch: `work/crossing-opening-data-validation-20261229`
PR #50, current head `16f01f9778edd7329ba36dd28bb18089de2995ca`.

## Delivered
- `Crossing-Unreal/Tools/Validate-ChapterGraph.py`: read-only structural validator for the existing legacy ChapterGraph contract.
- `Crossing-Unreal/Tools/tests/test_chapter_graph_validator.py`: five tests for valid data, missing targets, duplicate IDs, ending-label parity and malformed choices.
- Local Python fixture tests: 5 passed.

## Boundaries
This does not validate Campaign V2 parity, create maps/assets, compile Unreal, or establish PIE acceptance. No story text was added. Only paths under Crossing-Unreal/ were changed.

## Resume
Run the validator against the checked-out `Design/ChapterGraph.json`, add CI coverage within the folder boundary, then continue Opening Demo map/character integration. Unreal Editor and actual rigged assets remain acceptance dependencies.

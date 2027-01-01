# Crossing handoff — 2027-01-01

## Scope and branch
- Repository: `clawahmed-web/abshdy`
- Work confined to `Crossing-Unreal/`.
- Branch: `work/crossing-json-duplicate-chaptergraph-20270101`
- Final HEAD after source, regression and progress updates: `e552a761c50ad84be167ab29665333f4c21d1bf2`
- Base was the open PR #74 head `410796ba360fab054297745c48ddf0a6593fdfe1`; no PR was merged and `crossing-unreal` was not modified.

## Change
- `Tools/validate_story_world.py` adds `load_graph_text` with an `object_pairs_hook` that raises on duplicate JSON keys at any nesting depth. The CLI now uses this loader for `Design/ChapterGraph.json`.
- `Tools/test_validate_story_world_shape.py` adds duplicate root, nested node and nested metadata key regressions and a unique-key control.
- Source SHA: `da791aa96f661d8c98c35fc8b9d75a87a1a2f279`.
- Test SHA: `f2add6b80d022a45fa4e2ca199621b51777c9d0d`.

## Verification and limits
- Python tests were not run in this environment. The current repository workflow is the Blender smoke workflow and is not a ChapterGraph validator workflow. No CI result is claimed.
- No Unreal 5.9 compile, saved map, OpeningDemo PIE, packaged EXE/APK, or playable demo is claimed.
- ChapterGraph and WORLD_PLAN content were not rewritten. Campaign V2 remains the current direction; no narrative scenes or dialogue were authored.

## Resume
1. Run `python -m unittest discover -s Crossing-Unreal/Tools -p 'test_validate_story_world*.py'` from the repository root on this branch.
2. If it passes, retain this guard and add a scoped CI workflow only if the user permits changes outside `Crossing-Unreal/`; otherwise keep the test command documented and do not claim CI.
3. Resume the visual OpeningDemo work only with actual UE5.9 and approved character/environment assets. Keep 0/100 fully accepted until the engine and playable acceptance gates are evidenced.

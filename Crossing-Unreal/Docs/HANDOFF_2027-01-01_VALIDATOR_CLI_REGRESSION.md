# Crossing — Validator CLI regression handoff

Branch: work/crossing-cli-regression-test-20270101
Base CLI SHA: 37809451f4a6540c01fae04135827945ecebd3db

Change: added `Tools/test_run_story_world_validation.py`. It runs the standalone CLI against the repository's actual ChapterGraph and World Plan and asserts a JSON report with 69 planned locations, 13 nodes, five endings and a positive path count.

Verification performed: the CLI and `test_validate_story_world_json.py` were run in an isolated temporary Python harness populated from the exact GitHub source/data contents fetched at the base SHA. CLI returned 0 and reported 69 locations. JSON loader suite passed 4/4. This was not a full Git checkout and not a GitHub Actions run; Git clone was unavailable due DNS resolution failure. No Unreal Build/PIE or playable level was tested.

Commits:
- CLI regression test: f7895b62b83665ae04ee1f77d0212fb9659b8bfc
- Progress: 4c2f09bc6b245fcf36df7869f3bacc2ec7565cb4

Resume: run `python -m unittest discover -s Crossing-Unreal/Tools -p 'test_*.py' -v` in a real checkout; then run `python Crossing-Unreal/Tools/run_story_world_validation.py`. Fix any discrepancy before Opening Demo work. Do not alter story text or move workflow files outside `Crossing-Unreal/`.

Final test file commit: 9a027f1a3cc566756c1dc1f994b5a5aa1d976fa0. Combined test evidence was produced against the same fetched validator, CLI and data content. Progress update: d6543fe955b219cb74738f90943f27d44e2dd3bb.

# Crossing Validator CLI — strict JSON constants checkpoint

- Branch: work/crossing-validator-cli-20270101
- Base: crossing-unreal at 9f030c3c55eea914f639a7aebba9e411220f3301, with the standalone CLI work layered in PR #80.
- Hardened load_graph_text to reject NaN, Infinity and -Infinity in addition to duplicate keys.
- Added regression coverage for all three non-standard constants.
- The CLI still validates ChapterGraph and enforces the expected 69 planned locations.
- No Python execution or Unreal build is claimed in this handoff. The nested workflow remains undiscoverable by GitHub Actions because the repository workflow directory is at root; moving files outside Crossing-Unreal is prohibited by the task scope.
- Resume: run python -m unittest Crossing-Unreal/Tools/test_validate_story_world_json.py -v and python Crossing-Unreal/Tools/run_story_world_validation.py in an environment with Python. Record the actual result before proceeding to Opening Demo implementation.

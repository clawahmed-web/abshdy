# Crossing — node and choice integrity handoff

Scope: Crossing-Unreal/ only. Branch: work/crossing-node-choice-integrity-20270101.
Base: validator repair branch work/crossing-validator-fstring-fix-20270101 at 59f8f28f95578adfd65374d678b9c7ff807bdab2.

Implementation:
- validate_story_world.py now validates start node, ending label mapping, unique node IDs, scene strings, choice pair shape, unique choice IDs and destination references before graph traversal.
- test_validate_story_world_shape.py adds malformed choice/destination/start/scene cases and validates the current user-authored ChapterGraph.json against WORLD_PLAN.md.
- A regex correction preserves the existing parenthesized world scene token parser.

Commits:
- Validator integrity: 0fb4fbd8cba3991a8f2db837277bcd1d68f0a886
- Test additions: b02e3bbbea03e2ea3d00159e4c521188c61fcf22
- Scene-token regex correction: adaa46d18d53e29f935357c6b3e694f482b4bd8b
- Test fixture and current-graph regression: 66a5a76340d07624d6aa913919d9608353c142bd
- Progress update: eb52413b3b0e9122c6bfa7bd33f7dc4591e02b5c

Verification: not executed in this environment. No in-scope CI workflow is available without adding a repository-root workflow, which is outside the Crossing-Unreal-only constraint. No Unreal compile, PIE, EXE, APK or playable-level claim. No narrative content was changed.

Resume from the final branch HEAD. Run from Crossing-Unreal: python -m unittest discover -s Tools -p 'test_validate_story_world_shape.py'. Fix failures before expanding the Opening Demo tooling. Keep Campaign V2 as direction and do not write scenes/dialogue.

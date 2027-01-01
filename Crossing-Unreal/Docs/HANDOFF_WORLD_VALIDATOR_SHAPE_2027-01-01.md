# Crossing handoff — chapter/world validator input shape

Branch: `work/crossing-world-validator-shape-guard-20270101`, based directly on `crossing-unreal` at `9f030c3c55eea914f639a7aebba9e411220f3301`.

Source commit: `b16b819d9284ff317ba87b68f41ff561d3f68e05`.
Test commit: `3c932fdf6b1411c66e5ec675aa3219cddbd7f04b`.
Progress commit: `e3cfdbbdd279cb55db67c84122a7cc42a97aa1b1`.

`validate_story_world.validate` now rejects malformed graph roots, chapter lists, node lists, node records, IDs, chapter types and choices types with clear `ValueError` messages before graph traversal. New unittest coverage is in `Tools/test_validate_story_world_shape.py`.

Only `Crossing-Unreal/` is changed; no story, dialogue, chapter route or world content was authored or altered. Direct git clone/test execution was blocked by DNS resolution failure in this environment. No Actions run or Unreal compile/PIE result is claimed. Resume by running `python -m unittest discover -s Tools -p 'test_validate_story_world_shape.py'` from `Crossing-Unreal/`, then fix failures before expanding further.
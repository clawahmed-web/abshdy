# Crossing handoff — validator input shape guards

- Base: `crossing-unreal` at `9f030c3c55eea914f639a7aebba9e411220f3301`.
- Branch: `work/crossing-validator-input-shape-20270102`.
- HEAD: `298aea13a718fc70f2351d9d4bf9d42f34accb7d`.
- PR #104 is open as Draft; not merged.
- Changed only `Crossing-Unreal/Tools/validate_story_world.py` and added `Crossing-Unreal/Tools/test_story_world_input_shapes.py`.
- Validator now rejects a non-object graph, non-text world plan, non-list nodes/chapters/choices, malformed node IDs, and choice pairs with non-string or empty labels/destinations before graph traversal.
- Four regression tests use the canonical ChapterGraph and WORLD_PLAN files.
- Tests have not yet been executed locally or in CI in this cycle. No Unreal compile, PIE, EXE, APK, or playable Opening Demo is claimed.
- Story and dialogue content were not changed.
- Next: run the new test module and existing validator on this exact HEAD, fix any fixture/contract mismatch, then inspect Unreal availability and Opening Demo asset integration.

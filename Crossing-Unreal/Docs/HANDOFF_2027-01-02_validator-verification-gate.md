# Crossing validator verification gate — 2027-01-02

- Repository: clawahmed-web/abshdy.
- Scope: Crossing-Unreal/ only.
- Branch: work/crossing-validator-input-shape-20270102.
- Tested-source candidate HEAD before this handoff: 0a518825361d313720c0bd57b7c62a2b572417e0.
- PR #104 remains open and draft; no merge was performed.
- Four new malformed-input tests exist in Tools/test_story_world_input_shapes.py. They have not been executed in this environment.
- Exact-head pull_request workflow lookup returned no run for 0a518825361d313720c0bd57b7c62a2b572417e0. The repository's observed Crossing validation workflow runs do not establish a check on this PR head.
- Source inspection confirms the validator now rejects non-object graph input, non-text world input, malformed node/choice collection shapes, and non-string/empty choice labels or destinations before graph traversal.
- No story scenes, dialogue, or events were authored. No Unreal compile, PIE, Windows EXE, Android APK, or playable Opening Demo is claimed.
- Next: execute the four input-shape regressions together with the existing story-world validator tests on this exact source tree. If CI cannot be configured within the Crossing-Unreal-only scope, use an isolated Python checkout and record its exact fixture hashes and command output. Only after this gate passes, resume Opening Demo asset and level preflight.

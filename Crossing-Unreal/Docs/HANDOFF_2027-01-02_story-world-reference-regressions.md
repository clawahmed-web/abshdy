# Crossing handoff — story/world reference regressions

Date: 2027-01-02

## Scope
Only `Crossing-Unreal/` was changed. No story scenes, dialogue, or new narrative events were authored.

## Exact code checkpoint
- Test update commit: `2c358097f83a1513846e6dcb3d1d9267966037b7`
- Branch: `work/crossing-story-world-reference-guards-20270102`
- PR: #103 (open, draft; base `crossing-unreal`)

## Change
Expanded `Tools/test_validate_story_world_references.py` with two additional regressions:
- malformed choice entry is reported as a stable `ValueError`;
- duplicate choice labels are rejected.

The existing tests for approved graph, unknown start and dangling destination remain.

## Verification
A separate local synthetic-fixture check exercised a copied validator body and passed one valid graph plus four negative cases. This was not execution of the repository test file and is not a CI result. No GitHub Actions run was returned for the PR head at the time of this handoff. Unreal Engine compile and PIE were not run.

## Resume
1. Run `python -m unittest Crossing-Unreal/Tools/test_validate_story_world_references.py` from repository root in an available Python environment.
2. Fix any test/fixture mismatch before adding more validator cases.
3. Return to Opening Demo integration: identify the existing player/camera/interaction/save sources and assemble one Windows-first playable slice when Unreal 5.9 is available.
4. Do not add narrative content without the user's explicit request.

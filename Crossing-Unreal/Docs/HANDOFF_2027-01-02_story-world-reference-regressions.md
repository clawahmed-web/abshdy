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

## Verification — local Python regression
- Executed `python -m unittest /tmp/crossing-check/Tools/test_validate_story_world_references.py -v` using a temporary working copy populated from the branch files.
- Result: 5 tests passed (approved graph, unknown start, dangling destination, malformed choice entry, duplicate choice labels).
- The fetched validator blob (`cccf6a19d3f57cb4fc3a89f11481e456f4c9ad47`), test blob (`e8e36f212af62d9c06988ab25cff14cb29cc216b`), and WORLD_PLAN blob (`89bc674ffe269efbe3fbf48b5c5caa203208b53e`) were verified byte-for-byte against their Git blob SHAs in the temporary copy. ChapterGraph.json was recreated from the fetched source data for this run; byte identity of that JSON file was not verified.
- This is a local Python run, not GitHub Actions. No CI run was returned for the PR head. Unreal Engine compile and PIE were not run.

## Resume
1. Run `python -m unittest Crossing-Unreal/Tools/test_validate_story_world_references.py` from repository root in an available Python environment.
2. Fix any test/fixture mismatch before adding more validator cases.
3. Return to Opening Demo integration: identify the existing player/camera/interaction/save sources and assemble one Windows-first playable slice when Unreal 5.9 is available.
4. Do not add narrative content without the user's explicit request.

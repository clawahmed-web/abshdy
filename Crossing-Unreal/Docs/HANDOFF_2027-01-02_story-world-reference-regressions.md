# Crossing handoff — story/world reference regressions

Date: 2027-01-02

## Scope
Only `Crossing-Unreal/` was changed. No story scenes, dialogue, or new narrative events were authored.

## Exact code checkpoint
- Validator guard commit: `9d9788e18e664755030e60e6bea6b7dbef8ec840`
- Regression test commit: `048bc528b58ff65843db30d0a160582e884cc8ed`
- Branch: `work/crossing-story-world-reference-guards-20270102`
- PR: #103 (open, draft; base `crossing-unreal`)

## Change
The pre-traversal validator now rejects choice labels and destinations that are not non-empty strings. This closes a concrete malformed-data gap: unhashable list values previously could escape the intended stable `ValueError` path and raise an incidental `TypeError`.
Added two regressions:
- non-string choice destination is reported as `ValueError: Invalid choice entry`;
- non-string choice label is reported as `ValueError: Invalid choice entry`.

Existing checks remain for approved graph, unknown start, dangling destination, malformed choice shape and duplicate labels.

## Verification
- Ran the seven-test `StoryWorldReferenceTests` suite locally in an isolated temporary Python workspace.
- The test module and validator logic were populated from the fetched branch contents; the full fetched `ChapterGraph.json` and `WORLD_PLAN.md` content were used as fixtures.
- Result: 7 tests passed, including the two new malformed-type regressions.
- This is local Python evidence, not a GitHub Actions run. The temporary workspace was reconstructed from fetched text; no byte-for-byte checkout/commit verification is claimed.
- Unreal Engine compile and PIE were not run.

## Resume
1. Obtain a repository checkout-capable runner or a workflow with scope authorization to run the exact branch test file and publish exact-SHA CI evidence.
2. Continue Opening Demo integration by identifying existing player/camera/interaction/save sources; do not author narrative content.
3. Do not promote Khaled art or any other candidate without the established visual and Unreal acceptance gates.


## Follow-up — malformed start reference

- Validator commit: `c2622d178221517716180244b31754380dfc9e0f`.
- Regression commit: `dc4db5c4de3e9b4ed8023dc9a06b2c59f536de36`.
- The validator now rejects blank/non-string start references with the same stable `ValueError: Unknown start node` contract before dictionary membership.
- Added a regression where `graph['start']` is a list.
- The updated suite contains eight tests, but this latest eight-test revision has not been executed on a repository checkout or GitHub Actions. A container checkout attempt failed because DNS/network access to GitHub was unavailable; the branch has no matching workflow run. Do not claim the latest change is verified.
- Scope remains `Crossing-Unreal/` only. No story, dialogue, scene, or event content changed. Unreal compile/PIE remains NOT RUN.

# Campaign opening validator handoff — 2026-12-30 14:08 Africa/Cairo

## GitHub state
- PR #62 is open, unmerged and currently mergeable.
- Base: `crossing-unreal` at `70387315b9615add0a19016f85e8e5a3ed7d13ce`.
- Head: `work/crossing-campaign-opening-validator-20261230`.
- Exact head: `fc18c9d6227d668f419a340f880aff362e7daa7f`.
- No pull_request workflow run or separate commit status was returned for this exact head.

## Scope and story constraints
Work remains confined to `Crossing-Unreal/`. The approved Campaign V2 opening and world direction supersede the preserved legacy market graph as the opening. The user remains the author: do not add story scenes, dialogue or events without an explicit request. Deferred dimensions remain design-only.

## Existing evidence
The PR description records seven validator regression cases. Earlier isolated Python 3.13 fixture execution is documented, but this is not a full repository checkout run and not GitHub Actions. No Unreal 5.9 compile, map generation, PIE session, Windows package or Android package is evidenced.

## Resume gate
1. Obtain a complete checkout at this exact SHA.
2. Run the seven validator tests and the validator against the approved campaign JSON.
3. Record the exact command, interpreter version, exit code and output.
4. Only then address Windows UE5.9 preflight and OpeningDemo map assembly.
5. Keep source/data validation distinct from integrated assets, compilation and playable acceptance.

## Priority
A visually credible, playable farm/canal/desert/city opening with a replaceable human Khaled character, camera and movement takes priority over expanding untested story content.

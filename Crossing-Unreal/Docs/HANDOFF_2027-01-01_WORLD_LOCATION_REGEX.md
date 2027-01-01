# Crossing handoff — world location validator correction
Date: 2027-01-01 (Africa/Cairo)

## Scope
- Repository: `clawahmed-web/abshdy`.
- Only `Crossing-Unreal/` is changed.
- Branch: `work/crossing-fix-world-location-regex-20270101`.
- Parent: validator handoff branch HEAD `687d2b4e24f106a03651778a81a8953e1ef5be68`.

## Change
- Corrected `Tools/validate_story_world.py` location extraction regex to match ordinary parenthesized IDs such as `(Market)` in `Docs/WORLD_PLAN.md` rather than requiring literal backslashes.
- Extended `Tools/test_validate_story_world_json.py` to require 69 parsed planned locations while retaining duplicate-key tests.
- Source commit: `24f696ca3ef3693846412e411ca4c3d2b0e520d0`.
- Regression commit: `6631bff7526ae0b27fe762c538d16ae6a9d11312`.
- Progress update commit: `abec433e88b7f9dde528dcb0fd3101696a511cff`.

## Verification
- Tests and CLI have not been executed in this automation environment. No CI run was returned for the parent handoff SHA.
- No Unreal compile, PIE, EXE/APK, playable demo or visual QA is claimed.
- No story, dialogue, choice, campaign event or user-authored location content changed.

## Resume
From repository root:
`python -m unittest Crossing-Unreal/Tools/test_validate_story_world_json.py`
Then:
`python Crossing-Unreal/Tools/validate_story_world.py`
Record stdout and exit codes on the exact current HEAD. If tests pass, continue a small Opening Demo support-system package without authoring narrative content.

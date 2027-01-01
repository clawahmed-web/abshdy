# Crossing validator syntax and CI handoff

Scope: `Crossing-Unreal/` validator and tests; repository-level workflow exists only to run these checks. No story scenes, dialogue, or world events were authored.

Change: corrected validator f-string syntax in `Crossing-Unreal/Tools/validate_story_world.py`. Added `.github/workflows/crossing-story-validator.yml` to run malformed-data regressions and the current graph/world validation.

Branch: `work/crossing-validator-fstring-fix-20270101`
Source commit: `ad84a2b47a6eff8a27bd46f2e92c2f2b0f3c773b`
Workflow commit: `4bd2077c2f49b9013e52e3e3717ceef9511e1470`

Exact-head CI pending. No local test execution, Unreal compile, PIE, EXE, APK or playable-level claim.

Resume: inspect workflow logs and repair any validator/data failures before continuing the Opening Demo.

Verification update: PR workflow [53074070909](https://github.com/clawahmed-web/abshdy/actions/runs/53074070909) passed both malformed-data regressions and the current legacy ChapterGraph/World Plan validator. This validates the validator path only, not Campaign V2 opening runtime, Unreal compile, PIE or playable demo.
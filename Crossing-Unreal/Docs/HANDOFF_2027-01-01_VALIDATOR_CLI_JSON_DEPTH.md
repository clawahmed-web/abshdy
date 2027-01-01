# Crossing validator CLI — excessive JSON nesting regression

Branch: `work/crossing-json-depth-cli-guard-20270101`
Base: `work/crossing-cli-invalid-utf8-regression-20270101` at `ab8ec591676d3df89c245d32b6d825ee3b8d16d4`
PR: [#88](https://github.com/clawahmed-web/abshdy/pull/88), open/draft/unmerged.

## Change
The ChapterGraph JSON loader converts parser `RecursionError` from excessively nested input into a concise `ValueError`, allowing the CLI's fail-closed error path to return exit code 1 without a traceback. Added direct loader and end-to-end CLI regressions. Fixtures use 10,000 nesting levels; Python 3.12 accepted 2,000 levels, so that original fixture did not exercise the failure path.

## Verification
- Loader guard: `36ffcfc566e701b62444b5662bed1e936585b006`.
- CLI test: `b9230d257b435164380218251bc53c77e513a9b9`.
- Loader test: `4a0f95c41ae7a8fe44bbbdd13e5f90225960dcbb`.
- Final PR run [53151363662](https://github.com/clawahmed-web/abshdy/actions/runs/53151363662) passed: 5 loader tests, 6 CLI tests, and the positive 69-location acceptance gate (13 nodes, 24 paths, 5 endings).

## Scope
Only validator robustness, tests, CI and progress documentation changed. Story, dialogue, choices, campaign data, location definitions and assets remain untouched. No Unreal Build/PIE, playable level, EXE or APK is claimed.

## Resume
Next candidate: add a documented maximum ChapterGraph JSON input byte size before parsing, with loader and CLI tests for oversized input. Preserve the 69-location positive gate and all narrative content.

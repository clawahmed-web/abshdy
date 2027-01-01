# Crossing validator CLI — excessive JSON nesting regression

Branch: `work/crossing-json-depth-cli-guard-20270101`
Base: `work/crossing-cli-invalid-utf8-regression-20270101` at `ab8ec591676d3df89c245d32b6d825ee3b8d16d4`

## Change
The ChapterGraph JSON loader now converts parser `RecursionError` from excessively nested input into a concise `ValueError`, allowing the CLI's existing fail-closed error path to return exit code 1 without a traceback. Added direct loader and end-to-end CLI regressions using deeply nested JSON.

## Verification
- Loader commit: `36ffcfc566e701b62444b5662bed1e936585b006`.
- CLI test commit: `b9230d257b435164380218251bc53c77e513a9b9`.
- Loader regression commit: `4a0f95c41ae7a8fe44bbbdd13e5f90225960dcbb`.
- Tests have not been run from a real checkout in this session. No nested GitHub Actions workflow is available for Crossing-Unreal. No Unreal Build/PIE, playable level, EXE or APK is claimed.

## Scope
Only validator robustness and tests changed. Story, dialogue, choices, campaign data, location definitions and assets remain untouched.

## Resume
Run the focused CLI test and the complete Tools unittest suite from a real checkout, then verify the positive 69-location gate. Keep all user-authored narrative unchanged.

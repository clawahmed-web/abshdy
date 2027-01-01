# Crossing ChapterGraph document-shape validation

Date: 2027-01-01

## Change
- Added a fail-closed shape guard at the start of `validate`.
- Check the version, start node identifier, chapters container, ending-label object, nodes array, and each node's identifier, chapter scalar, choices array, optional ending flag, scene identifier, and choice pair shape.
- Malformed documents now produce focused `ValueError` messages instead of leaking incidental `KeyError`, `TypeError`, or later traversal errors.
- Added direct malformed-shape regressions and a CLI regression proving a malformed graph exits cleanly without a traceback.

## Verification
- Shape guard implementation: `1ec1140f6c8cc4e713271f158c7bbd765c5e9931`.
- Direct shape tests: `a17b33be63ddfd1f4934aad459fae5c5e641c40a`, regex correction: `3f7900a43487442c9eae9ce7fff75d0357810c47`.
- CLI shape regression: `012235e57e27c10e86be04f8fb6437fe90cae1f1`.
- Exact-head validator push CI [run 53161034911](https://github.com/clawahmed-web/abshdy/actions/runs/53161034911) passed on code/test commit `012235e57e27c10e86be04f8fb6437fe90cae1f1`: 11 validator tests and 9 CLI tests passed; the 69-location acceptance gate passed (13 nodes, 24 paths, 5 endings).
- No narrative, dialogue, choice, campaign or asset changes. No Unreal compile/PIE or packaged build claimed.

## Constraints
- All changes remain under `Crossing-Unreal/`.
- Stacked on Crossing PR #93; do not merge without owner approval.

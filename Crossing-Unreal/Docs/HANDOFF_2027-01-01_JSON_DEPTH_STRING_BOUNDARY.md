# Crossing handoff — JSON depth string-boundary regression

Branch: `work/crossing-json-depth-string-boundary-20270101`
Base: `ad9e3917739bb817bd5e07c0e675b425f936ab22`
Test commit: `f79a75c9915950aaa271b10cda545c484270b754`
Progress commit: `f59a1ba1281340548818973e7dd0b90db7367d23`

## Change
- Added a regression for bracket-like and quote characters inside JSON strings.
- The campaign parser's nesting scan must ignore all structural-looking characters while inside quoted strings, including escaped quote boundaries.
- No campaign narrative, dialogue, choice, or approved outline data changed.

## Verification
- Exact-head Python 3.12 campaign validator CI passed on test SHA `f79a75c9915950aaa271b10cda545c484270b754` (run [53171173145](https://github.com/clawahmed-web/abshdy/actions/runs/53171173145)). The final documentation handoff commit follows the tested source SHA.
- No Unreal compile, PIE, map generation, or packaged build is claimed.

## Resume
1. Inspect CI for exact test commit `f79a75c9915950aaa271b10cda545c484270b754`.
2. If green, continue only with validator boundary cases or opening-demo tooling verifiable without Unreal.
3. Do not author story scenes or dialogue; owner-authored campaign remains source of truth.

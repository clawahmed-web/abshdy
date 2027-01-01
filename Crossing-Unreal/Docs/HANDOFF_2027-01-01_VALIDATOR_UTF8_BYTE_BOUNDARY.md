# Crossing ChapterGraph UTF-8 byte-boundary regression

Branch: `work/crossing-json-utf8-byte-boundary-20270101`
Base: `work/crossing-json-byte-limit-20270101`

## Change
- Added a loader regression whose JSON payload is exactly 1,000,000 UTF-8 bytes and contains a large multibyte `é` string.
- Added one-byte-over-boundary rejection for that multibyte payload.
- Added a CLI regression writing 500,000 `é` characters, proving the pre-read file-size guard uses encoded byte size rather than character count.
- Existing ASCII exact-boundary, oversized CLI, JSON-depth and 69-location acceptance tests remain in place.

## Verification
- Loader and CLI regressions are included in the repository-root Crossing validator workflow.
- Exact-head CI is pending; no pass claimed yet.

## Scope
Only Crossing validator tests and this handoff are changed. Story, dialogue, choices, campaign data and assets are untouched. No Unreal compile/PIE or packaged build claimed.

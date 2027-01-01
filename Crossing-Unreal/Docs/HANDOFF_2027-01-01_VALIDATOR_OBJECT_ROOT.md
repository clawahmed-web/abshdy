# Crossing ChapterGraph object-root validation

Date: 2027-01-01

## Change
- Tightened `load_graph_text` to require the parsed JSON root to be an object/dictionary.
- Reject valid JSON scalars and arrays (`null`, booleans, numbers, strings, and arrays) with the concise error `ChapterGraph JSON root must be an object`.
- Added direct loader regression coverage for representative non-object root types.
- This closes a public loader contract gap: valid JSON syntax alone does not make a valid ChapterGraph document.

## Verification
- Loader implementation commit: `013aed54d36d7fe74105cc2e146296f87f9a23f4`.
- Direct regression commit: `63cd1f21870316ef5cc5c6d1e71e858326aaeb09`.
- Exact-head root validator CI [run 53160171198](https://github.com/clawahmed-web/abshdy/actions/runs/53160171198) passed on code/test SHA `63cd1f21870316ef5cc5c6d1e71e858326aaeb09`: loader and CLI regression suites passed, and the 69-location acceptance gate passed (13 nodes, 24 paths, 5 endings).
- No narrative, dialogue, choice, campaign or asset changes. No Unreal compile/PIE or packaged build claimed.

## Constraints
- All changes remain under `Crossing-Unreal/`.
- Keep PRs stacked and unmerged pending owner approval.

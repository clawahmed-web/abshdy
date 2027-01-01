# Crossing ChapterGraph JSON byte limit

Branch: `work/crossing-json-byte-limit-20270101`
Base: `work/crossing-json-depth-cli-guard-20270101` at `765480d1dfa9411f75b3137717e5283efcdb835f`

## Change
- Set `MAX_CHAPTER_GRAPH_BYTES = 1_000_000`.
- The text loader rejects non-text input, invalid UTF-8 text, and payloads above the 1,000,000-byte UTF-8 limit before JSON parsing.
- The CLI checks the file size before reading it, so an oversized graph is rejected without loading the file contents.
- Added an exact-boundary loader test (1,000,000 bytes accepted; 1,000,001 rejected) and a CLI oversized-file regression requiring exit code 1, empty stdout, concise stderr, and no traceback.

## Verification
- Loader: `f370fabf6203f49e535982e447607c387beec003`.
- CLI pre-read guard: `25d54d1ada9e78780d232fc0b25915e705d3503f`.
- Exact-boundary test: `b6b3ccf223ccc8f66f2159e83616d5ed2d98564f`.
- CLI regression: `967368620cbe081fc600a00de646928acef8171e`.
- Exact-head GitHub Actions pending; no pass claimed.
- Existing depth, duplicate-key, malformed JSON, invalid UTF-8 and 69-location positive checks remain in scope.

## Scope
Only Crossing validator, tests and documentation changed. Narrative, dialogue, choices, campaign data and assets remain untouched. No Unreal compile/PIE or packaged build claimed.

# Patch 016 — Conversation-store recovery

Date: 2026-12-04  
State: Implemented and CI-verified.

## Delivered

- On startup, if the main `store.json` is absent, the server checks the complete `store.json.tmp` snapshot left by the existing atomic-save flow.
- Recovery accepts only a JSON object with the expected user/conversation arrays and settings object, then atomically renames it to `store.json`. Invalid or partial temporary JSON is not restored.
- Existing main-store parse errors still fail startup instead of silently replacing the user's data.
- Added one regression proving saved owner conversations can be recovered after an interrupted rename, and one proving 12 concurrent conversation creates leave a valid store with no temporary file.
- The existing server-restart persistence check remains unchanged.

## Verification

- GitHub Actions [run 47357005331](https://github.com/clawahmed-web/abshdy/actions/runs/47357005331) passed 33/33 Node tests, syntax checks, backup restore verification (6 files / 11,774 bytes), Android unit tests/build, and the APK no-Internet-permission check.
- Debug APK artifact [15853641789](https://github.com/clawahmed-web/abshdy/actions/runs/47357005331/artifacts/15853641789) expires 2026-12-11; artifact ZIP SHA-256 is `997b857110a356bc7f01f583201201a4f8eb6c34a789e12a888918e9ea452f21`.
- No real owner records or runtime data were committed.

## Next

Continue original Patch 017. The concurrent write check covers the server-side store path; multi-process writers and power-loss/fsync durability remain outside this test.

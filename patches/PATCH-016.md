# Patch 016 — Conversation-store recovery

Date: 2026-12-04  
State: Implemented; CI verification pending.

## Delivered

- On startup, if the main `store.json` is absent, the server checks the complete `store.json.tmp` snapshot left by the existing atomic-save flow.
- Recovery accepts only a JSON object with the expected user/conversation arrays and settings object, then atomically renames it to `store.json`. Invalid or partial temporary JSON is not restored.
- Existing main-store parse errors still fail startup instead of silently replacing the user's data.
- Added one regression proving saved owner conversations can be recovered after an interrupted rename, and one proving 12 concurrent conversation creates leave a valid store with no temporary file.
- The existing server-restart persistence check remains unchanged.

## Verification

- Node tests and JavaScript syntax checks: pending this commit's CI.
- Android build and no-Internet-permission check: pending this commit's CI.
- No real owner records or runtime data were committed.

## Next

Record CI evidence, then continue original Patch 017. The concurrent write check covers the server-side store path; multi-process writers and power-loss/fsync durability remain outside this test.

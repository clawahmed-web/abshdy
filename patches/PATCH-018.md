# Patch 018 — New chat and delete isolation

Date: 2026-12-04  
State: API behavior implemented and test-covered; CI pending; browser review remains open.

## Delivered

- Added an integration regression for permanent deletion after creating two conversations.
- The test checks the selected chat disappears from the API list and persisted JSON, a sibling remains intact, and repeating deletion returns 404.
- The existing UI still asks for confirmation before permanent deletion and refreshes the list after success.

## Verification

- GitHub Actions Node tests, syntax checks, backup restore, Android unit tests/build, and APK permission check: pending this commit.
- Real browser confirmation, keyboard, and small-screen review: not verified.

## Next

Record CI evidence, then continue original Patch 019.

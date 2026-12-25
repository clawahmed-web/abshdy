# Patch 018 — New chat and delete isolation

Date: 2026-12-04  
State: API behavior implemented and CI-verified; browser review remains open.

## Delivered

- Added an integration regression for permanent deletion after creating two conversations.
- The test checks the selected chat disappears from the API list and persisted JSON, a sibling remains intact, and repeating deletion returns 404.
- The existing UI still asks for confirmation before permanent deletion and refreshes the list after success.

## Verification

- GitHub Actions [run 47359478880](https://github.com/clawahmed-web/abshdy/actions/runs/47359478880) passed Node tests, JavaScript syntax checks, backup restore, Android unit tests/build, and APK permission verification.
- APK preview artifact [15853870862](https://github.com/clawahmed-web/abshdy/actions/runs/47359478880/artifacts/15853870862) is available until 2026-12-11.
- Real browser confirmation, keyboard, and small-screen review: not verified.

## Next

Record CI evidence, then continue original Patch 019.

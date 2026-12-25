# Patch 017 — Conversation archive and restore

Date: 2026-12-04  
State: Implemented and CI-verified; browser review remains open.

## Delivered

- Added owner-scoped reversible archiving with an archived timestamp. Existing conversations remain stored and available for restoration.
- Added an archive-list filter and a toolbar action that changes between Archive and Restore.
- Kept permanent DELETE separate from archiving.
- Added API coverage for rejecting non-boolean archive state, hiding archived chats from the recent list, listing them in the archive, restoring them, and retaining the conversation.

## Verification

- GitHub Actions [run 47358386704](https://github.com/clawahmed-web/abshdy/actions/runs/47358386704) passed 34/34 Node tests, JavaScript syntax checks, backup restore verification (6 files / 11,774 bytes), Android unit tests/build, and the APK no-Internet-permission check.
- Debug APK artifact [15853940480](https://github.com/clawahmed-web/abshdy/actions/runs/47358386704/artifacts/15853940480) expires 2026-12-11; artifact ZIP SHA-256 is `8eb5d4350c699e33b2375bedf9b9c0065acdd560fc7c278575795539cfeb3d63`.
- Browser layout, keyboard/screen-reader review, and real archive/export flow: not verified.

## Next

Continue original Patch 018. Finish browser QA and Markdown export verification in a later UI-focused pass.

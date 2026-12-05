# PATCH-028 — Owner audit history

## Completed

- Added owner-only, paginated audit history with JSON download, retaining up to the latest 1,000 events.
- Recorded rule create/update/delete, library file upload/delete, member account creation/enable/disable, recovery-code rotation, and safe owner settings categories.
- Excluded rule text, file names and contents, passwords, recovery codes, and provider API keys from history and export.
- Added Arabic and English audit-history UI with refresh and download controls.
- Kept audit writes in the same persisted store update as their underlying change; failed saves roll back the change and its event.

## Verification

- Local Node suite: 68/68 passed.
- `node --check server.mjs` and `node --check web/app.js`: passed.
- V1 restore drill: 6 files / 11,774 bytes restored and temporary output removed.
- GitHub Actions run: pending after push to `develop`.

## Next

- Continue original PATCH-029.
- Prioritize the user's mesh-level 3D editing goal: add/remove geometry and regions; robust mesh repair, segmentation, and boolean operations remain open.

# PATCH-047 — Explicit image retention and verifiable deletion

## Completed

- Added Arabic and English library guidance: images in chat, OCR, and 3D are temporary by default. A local copy is kept only when the user explicitly saves the file in the library.
- Verified that an explicitly saved PNG is stored as a separate local binary while `store.json` contains metadata only; download returns the exact bytes.
- Verified deletion removes the active `.bin` file and metadata, and later download returns 404. Existing tests cover temporary chat/OCR/3D image handling.
- Focused UI/storage tests passed 2/2. The complete Node suite passed 126/126 on Node 24.22.3. JavaScript syntax and CRLF-aware whitespace checks passed.

## CI

- Preview run [47542792925](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check. APK artifact [15942191953](https://github.com/clawahmed-web/abshdy/actions/runs/47542792925/artifacts/15942191953) expires 2026-12-12.
- Local OCR workflow [47542792912](https://github.com/clawahmed-web/abshdy/actions/runs/47542792912) passed.

## Limits

- Deletion removes Abshdy's active stored copy. This is not a promise of secure erasure from filesystem snapshots or backups.

## Next

- Continue with original PATCH-049: accessible image preview and progress indicator.

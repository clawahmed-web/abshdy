# PATCH-047 — Explicit image retention and verifiable deletion

## Completed

- Added Arabic and English library guidance: images in chat, OCR, and 3D are temporary by default. A local copy is kept only when the user explicitly saves the file in the library.
- Verified that an explicitly saved PNG is stored as a separate local binary while `store.json` contains metadata only; download returns the exact bytes.
- Verified deletion removes the active `.bin` file and metadata, and later download returns 404. Existing tests cover temporary chat/OCR/3D image handling.
- Focused UI/storage tests passed 2/2. The complete Node suite passed 126/126 on Node 24.22.3. JavaScript syntax and CRLF-aware whitespace checks passed.

## Limits

- Deletion removes Abshdy's active stored copy. This is not a promise of secure erasure from filesystem snapshots or backups.
- Preview CI for this patch is pending.

## Next

- Continue with original PATCH-048: multiple image inputs and local PDF page extraction with size/page bounds, progress, and temporary-file cleanup.

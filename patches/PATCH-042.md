# PATCH-042 — image upload boundary verification

## Completed

- Verified the existing 8 MiB chat/stream/OCR boundary and 20 MiB 3D reconstruction boundary.
- Tests cover exact-limit and one-byte-over payloads, malformed Base64, MIME/signature mismatch, and confirm that rejected images never reach the model, OCR process, or persistent conversation store.
- Existing library-file uploads remain separately capped at 8 MiB.

## Verification

- Full Node suite: 116/116 passed, including the cross-endpoint image boundary integration test.
- JavaScript syntax and whitespace checks passed.

## Remaining work

- The owner reported that 8 MiB is too small for chat image uploads. PATCH-042-A raises chat and OCR image uploads to match the existing 20 MiB 3D limit, then rechecks exact and over-limit behavior. Original numbering is unchanged.

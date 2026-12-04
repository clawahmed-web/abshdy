# Patch 014 — Consistent image payload validation

Date: 2026-12-04  
State: Implemented and locally verified; GitHub Actions verification runs after the commit is published.

## Delivered

- Replaced the separate validation branches in regular chat, streaming chat, and OCR with one `validateImagePayload` helper.
- The helper accepts only JPEG, PNG, and WebP; checks canonical padded or unpadded Base64; enforces the 8 MiB decoded-byte limit; and matches the declared MIME type to the file signature.
- Invalid MIME returns 415, oversized data returns 413, and malformed Base64 or a signature mismatch returns 400 consistently across all three routes.
- Rejected images do not reach the model/OCR process, create a stored chat message, or persist image bytes.
- Added route-by-route regression checks for bad Base64, unsupported MIME, and mismatched signature while retaining exact 8 MiB / 8 MiB + 1 byte tests.

## Verified

- `node --test`: 28 tests passed, 0 failed, 0 skipped.
- `node --check server.mjs`, `node --check web/app.js`, and `git diff --check`: passed.
- `node scripts/restore-drill.mjs`: restored six files (11,774 bytes), verified contents, and removed its temporary directory.

## Still open

- These checks validate the encoded payload and file signature; they do not decode every image or prove real model/OCR quality.
- Inserted 013-A physical-device inference and 013-B acquisition/training plus the 5,000-image held-out handwriting/prescription evaluation remain incomplete.

## Next

Continue the original V120 sequence at Patch 015 while keeping inserted work tracked separately.

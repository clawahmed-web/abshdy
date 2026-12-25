# PATCH-041 — shared image payload validation

## Completed

- Extracted one image-payload validator used by chat, chat streaming, OCR, and image-to-3D reconstruction.
- It enforces the declared JPEG/PNG/WebP MIME type, standard base64 (including the supported unpadded form), matching file signatures, and the caller's exact byte limit. The 3D route retains its separate 20 MiB limit; chat/OCR use 8 MiB.
- Added focused fixtures for all three signatures, MIME mismatches, malformed and URL-safe data, padding, empty/short data, and exact/over-limit behavior. Existing endpoint integration tests cover the shared chat/stream/OCR boundary.

## Verification

- Image-validation unit tests: 6/6 passed.
- Full Node suite: 116/116 passed, including chat, stream, OCR, and 3D request coverage.
- JavaScript syntax and whitespace checks passed.
- GitHub Actions [run 47533312519](https://github.com/clawahmed-web/abshdy/actions/runs/47533312519) passed Node, backup, Android build, and APK no-Internet-permission checks. It uploaded preview artifact [15938386187](https://github.com/clawahmed-web/abshdy/actions/runs/47533312519/artifacts/15938386187) for the PATCH-041 head.

## Remaining work

- This validates encoding and file signatures; it does not fully decode pixels or prove an image is visually intact. Broader corrupted-image fixtures and decoder-level checks remain open.
- Original PATCH-042 is next. Original numbering is unchanged.

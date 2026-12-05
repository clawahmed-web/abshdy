# PATCH-042-A — raise local chat image uploads to 20 MiB

## Owner request

The owner reported that an 8 MiB image limit prevented larger image uploads for chat and OCR. This inserted item keeps the original PATCH-042 record and raises the chat/OCR image limit to the existing 20 MiB 3D limit.

## Completed

- Raised the shared default image limit from 8 MiB to 20 MiB for chat, streaming chat, and OCR. The 3D reconstruction path remains 20 MiB; library file attachments remain 8 MiB.
- Updated the chat picker size check, rejection message, and Arabic/English size hint to 20 MiB.
- Updated the cross-endpoint integration test to verify exact 20 MiB acceptance and 20 MiB + 1 byte rejection before model, OCR, or persistence. The 28 MiB JSON request ceiling still accommodates a 20 MiB Base64 image.

## Verification

- Image validator unit tests: 6/6 passed.
- Full Node suite: 116/116 passed, including exact 20 MiB chat/stream/OCR and 3D boundaries.
- JavaScript syntax and whitespace checks passed.
- GitHub Actions [run 47535555408](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408) passed the Node suite, backup verification, Android APK build, and no-Internet-permission check. APK artifact [15939317333](https://github.com/clawahmed-web/abshdy/actions/runs/47535555408/artifacts/15939317333) expires 2026-12-12.

## Remaining work

- The owner should retry the original larger photo in chat after the updated app is available. Image pixel decoding and the 3D mesh quality issue remain separate work; this patch only raises the byte-size limit.
- The inserted suffix leaves the original 120-item numbering unchanged; original PATCH-043 is next.

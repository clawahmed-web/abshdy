# PATCH-048 — Batch images and local PDF OCR

## Completed

- Added a bilingual batch OCR picker for JPEG, PNG, WebP, and PDF. Each file is limited to 20 MiB; a batch can contain up to 10 files and at most 10 images/PDF pages in total. Files run sequentially, progress is exposed through an accessible live status, and extracted text is appended to the prompt for user review.
- Added authenticated `POST /api/ocr/pdf`. Local Poppler `pdfinfo` reads the page count, then `pdftoppm` renders one page at a time with a 2,048-pixel maximum edge. The existing local Nuqta/Tesseract OCR adapter recognizes each rendered PNG.
- The PDF, page images, and OCR input images are temporary. Cleanup runs after success and failure. OCR responses use `Cache-Control: no-store`; PDF/image contents are not added to application storage or conversation history by this feature.
- Focused PDF validation and integration tests passed 4/4. They cover real local Poppler rendering, OCR-process image handoff, invalid PDF headers/MIME/base64, invalid and excessive page limits, missing Poppler, and temporary-file cleanup. The complete Node suite passed 130/130 on Node 24.22.3. JavaScript syntax and CRLF-aware whitespace checks passed.
- Added `npm run verify:ocr:pdf`, a two-page synthetic English PDF check, and updated OCR CI to install Poppler before tests and run the check with real Tesseract. OCR CI [run 47545572078](https://github.com/clawahmed-web/abshdy/actions/runs/47545572078) passed with Tesseract 5.5.0; both expected page strings were recognized. Preview CI [run 47545572094](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094) passed Node, backup verification, Android debug build, and the APK no-Internet-permission check. Artifact [15943740386](https://github.com/clawahmed-web/abshdy/actions/runs/47545572094/artifacts/15943740386) expires 2026-12-12.

## Limits

- Real Tesseract recognition of a two-page synthetic PDF passed in CI. This verifies the multi-page pipeline only; it does not establish general OCR accuracy. Tesseract is not installed locally.
- PDF OCR needs local Poppler (`pdfinfo` and `pdftoppm`). Without it the app returns a local dependency error. No cloud service is used.
- The limit is 10 total image/PDF pages, 20 MiB per uploaded file, 2,048 pixels per rendered page edge, and 12 MiB per rendered PNG. `pdfinfo` has a 15-second timeout; each page render has a 60-second timeout; the existing OCR process retains its 30-second timeout.

## Next

- Continue with original PATCH-049: accessible image preview and progress indicator.

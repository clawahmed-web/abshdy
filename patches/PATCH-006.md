# Patch 006 — Local OCR

Date: 2026-12-03
State: complete; recorded as its own fast-forward commit on remote develop after Patch 005

## Delivered

- Added an authenticated /api/ocr endpoint for JPEG, PNG, and WebP uploads up to 8 MB.
- Validates MIME type, image signatures, base64 data, and language names before starting OCR.
- Runs local Tesseract with direct process arguments and no shell, writes the image to a private temporary directory, caps output at 16,000 characters, stops after 30 seconds, and removes the temporary directory.
- Added an image-chat button that inserts recognized text into the editable prompt. The user can review it before sending; the OCR request does not save the image or text to conversation history.
- Added bilingual UI messages and bumped the installable shell cache.

## Checks

- npm test: PASS — 16 tests, 16 passed, 0 failed.
- node --check server.mjs: PASS.
- node --check web/app.js: PASS.
- node --check web/service-worker.js: PASS.
- node --check workers/enroll.mjs: PASS.
- node --check workers/ollama-worker.mjs: PASS.
- git diff --check: PASS.
- Mock OCR integration verified auth, image signature validation, stdout argument handling, returned text, temporary-file cleanup, and no image bytes in persistent store.

## Still open

- Tesseract is not installed in this environment. Real OCR output, Arabic/English language data, and recognition accuracy have not been tested.
- OCR requires a local Tesseract installation with ara and eng language data. The executable can be selected with TESSERACT_CMD; languages default to ara+eng and can be set with TESSERACT_LANGS.
- Browser visual and keyboard review remains open.
- OCR currently handles individual images; it does not extract text from PDFs or office documents.

## Next

Patch 007: improve the shared library with rule editing/deletion and file removal. OCR fixture evaluation is still open until a local Tesseract engine is available.

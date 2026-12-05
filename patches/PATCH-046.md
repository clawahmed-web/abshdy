# PATCH-046 — Bilingual printed OCR evaluation

## Implemented

- The synthetic Arabic/English evaluation now reports per-image character and word error rates, exact match, coverage, and latency. It groups high-resolution printed and low-resolution samples separately.
- The 30% CER gate applies only to high-quality printed fixtures. Low-resolution samples remain visible in the report but do not become a general accuracy claim.
- Added a native Windows GDI+ renderer for the four PNG fixtures; it does not require Python or Pillow. Non-Windows systems keep the Python/Pillow route, with configurable Arabic-capable fonts.
- Added `npm run verify:ocr` and enabled the real Tesseract workflow on `develop` pushes and manual dispatch. CI runs local Tesseract on its temporary runner with synthetic fixtures only; no user images are uploaded and no inference service is used.

## Local evidence

- Focused OCR benchmark tests passed 5/5, including PNG signature, dimensions, distinct-image checks, and the Windows renderer.
- Full Node suite passed 125/125. `node --check` passed for the changed JavaScript modules; CRLF-aware `git diff --check` passed.
- The Windows Arabic RTL fixture was rendered and visually inspected. No local Tesseract executable is installed, so no local OCR accuracy result is claimed.

## Remaining

- The real Tesseract CI result for this patch is pending.
- The separate 5,000-image handwriting/prescription evaluation remains open under [HANDWRITING_OCR_PLAN.md](HANDWRITING_OCR_PLAN.md); these four synthetic printed fixtures do not count toward that target.

## Next

- Continue with original PATCH-047: user-controlled retention and verifiable deletion of uploaded images and OCR results.

# PATCH-045 — Harden optional Tesseract OCR

## Completed and verified

- Preserved the 30-second OCR process timeout and added an internal server option for short deterministic timeout tests.
- Added integration coverage for a nonzero Tesseract exit, missing Arabic language data, timeout, excessive output, and a missing executable.
- Verified that all tested failure paths remove the temporary image. Generic process errors do not expose stderr details.
- The focused OCR integration set passed 3/3. The complete Node test suite passed 123/123 on Node 24.22.3. `node --check` passed for the changed JavaScript files; `git diff --check` passed with CRLF-aware whitespace handling.
- GitHub Actions [run 47539867446](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446) passed Node tests, backup verification, Android build, and APK no-Internet-permission verification. APK artifact [15940787589](https://github.com/clawahmed-web/abshdy/actions/runs/47539867446/artifacts/15940787589) expires 2026-12-12.

## Still open

- This environment has no Tesseract executable or Arabic/English language packs. Real OCR accuracy, latency, and behavior on printed Arabic/English images remain unverified; this patch stays partial.
- `npm` is unavailable in this environment, so tests were run directly through `node --test`.

## Next

- Continue with original PATCH-046: evaluate Arabic and English OCR on reference images and report errors clearly.

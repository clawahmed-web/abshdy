# Original PATCH-055 — OBJ units, axes, and face-index verification

## Implemented and verified

- OBJ exports now include a comment identifying all vertex coordinates as millimeters. The bilingual 3D Studio also states that OBJ exports use the scene's X/Y/Z axes and millimeter dimensions.
- Added an independent test-only OBJ reader. It parses the exported text rather than calling the app's OBJ import parser, checks positive one-based face references stay inside each named object's vertex range, triangulates polygon faces, and compares the face topology with the original scene.
- The round-trip fixture uses an asymmetric 10 × 20 × 30 mm box at a nonzero world position plus a separate rotated and scaled cylinder. The independent reader confirms the box axes are not swapped, its center remains [17, -23, 31], and the second object's indexes are offset correctly.

## Verification

- Focused mesh-editor and OBJ parser tests passed 27/27.
- Full Node suite passed 143/143. `node --check` passed for `server.mjs`, `web/app.js`, `web/mesh-editor.js`, and `web/mesh-viewer.js`; CRLF-aware `git diff --check` passed.
- GitHub Actions [run 47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) passed Node tests, backup verification, Android build/tests, the no-Internet-permission check, and release publishing. OCR run [47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) passed.
- Permanent release [preview-bcaa5f686a4f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bcaa5f686a4f) contains the full source ZIP, Android preview APK, and checksums.
- No standalone OBJ viewer was found on PATH or in the Start menu on this machine. The AppX inventory was inaccessible, so external-viewer import was not verified. This test is an independent text reader, not an external application check.

## Still open

- Import a generated OBJ into a standalone mesh viewer and confirm its scene axes and dimensions. The comment documents millimeters; an external program may still require an explicit millimeter import setting because OBJ does not standardize units.
- Browser inspection and slicer import remain manual checks; no slicer result is claimed.
- Manual import into a standalone OBJ viewer, browser inspection, and slicer import remain open.

## Next

- Resume original PATCH-056 after publication; retain the external viewer check as open evidence.

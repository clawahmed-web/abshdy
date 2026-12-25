# Inserted PATCH-057-B — per-part color editing and OBJ/MTL export

## Implemented

- Added a color picker for the selected 3D part. A color change updates only that part's material, preserves its geometry and opacity, and creates one undo checkpoint.
- Added a paired OBJ+MTL export. Each OBJ object references its own MTL material, and each MTL entry stores the part's flat base color and opacity.
- Kept the existing separate closed-mesh STL export for printing. UI text explains that STL does not contain color and embedded texture images are not included in OBJ/MTL output.

## Verification

- Focused mesh-editor and 3D UI checks passed 41/41, including per-object isolation, alpha preservation, source immutability, invalid color rejection, and separate material/color export for two parts.
- `node --check` passed for `web/app.js`, `web/mesh-editor.js`, `test/mesh-editor.test.mjs`, and `test/triposr-ui.test.mjs`.
- GitHub Actions [run 47596481716](https://github.com/clawahmed-web/abshdy/actions/runs/47596481716) passed Node tests, backup verification, Android build, APK offline-permission verification, and source packaging. OCR [run 47596481735](https://github.com/clawahmed-web/abshdy/actions/runs/47596481735) passed. Release [preview-0ce7736e958f](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0ce7736e958f) contains the APK, source ZIP, and SHA-256 sums. `npm` is unavailable locally, so these were focused direct Node tests rather than `npm test`.

## Limits and next work

- Color applies to a whole part as one flat material color; vertex or face painting and texture editing are not provided. STL stores geometry only, so the colors live in the paired MTL file. The OBJ and MTL must stay together. No external viewer or slicer was used to verify how another application displays the colors.
- The TripoSR source, Python environment, and weights are not configured here. The workspace probe found Python 3.12.3 and an RTX 3050 Laptop GPU with 6 GB, but no PyTorch or Pillow; it did not match the owner-declared Lenovo profile. No real image-to-mesh inference was run.
- Next, inserted PATCH-057-C improves local TripoSR setup/runtime diagnostics and low-VRAM retries before resuming original PATCH-058. Keep the original 120 patch numbers unchanged.

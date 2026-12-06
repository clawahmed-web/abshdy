# Inserted PATCH-065-N — preview cuts to fit the printer

The web editor previews cut planes and the dimensions of every resulting part if a closed mesh exceeds the printer's build volume on one world axis. It measures the actual capped meshes before enabling Apply. One undo restores the source part. Cuts follow world axes even for rotated and scaled parts. Face colors survive the cut, and the preview leaves the scene intact until Apply.

## Verification

- Focused print, mesh, and UI checks passed 78/78. [CI 47627861377](https://github.com/clawahmed-web/abshdy/actions/runs/47627861377), [OCR 47627861397](https://github.com/clawahmed-web/abshdy/actions/runs/47627861397), and [Preview preview-58f5f9ad996e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-58f5f9ad996e) passed.
- JavaScript syntax checks passed for the app, print functions, and mesh editor.
- The transformed-part test checked closed surfaces, millimeter dimensions, combined volume, and face colors. It also checked that the source scene remained intact before Apply.
- [Source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-58f5f9ad996e/SHA256SUMS.txt).

## Remaining

Automatic planning supports one oversized axis and up to 12 pieces. Complex sections may still require manual cuts. A slicer and a physical print remain unverified. Next: PATCH-065-O for real local TripoSR verification and its setup blockers.

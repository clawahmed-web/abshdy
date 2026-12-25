# Inserted PATCH-065-P — keep reconstructed colors editable

- The editor imports normalized RGB from colored OBJ vertices, including TripoSR output, into editable per-face colors. The existing surface paint and print export retain those colors. An explicit whole-part color action is undoable.
- Vertex RGB is averaged for each rendered triangle. This keeps editable colors in the editor's material format and does not require texture maps. OBJ geometry, ordinary homogeneous vertices, and MTL base materials remain supported.

## Verification

- 62/62 focused mesh, OBJ, and UI tests and JavaScript syntax checks passed. [CI 47630215740](https://github.com/clawahmed-web/abshdy/actions/runs/47630215740), [OCR 47630215724](https://github.com/clawahmed-web/abshdy/actions/runs/47630215724), and [Preview preview-5b62752e3463](https://github.com/clawahmed-web/abshdy/releases/tag/preview-5b62752e3463) passed.
- The color tests covered normalized RGB, black, malformed optional colors, and applying one color to the full part without changing its geometry.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-5b62752e3463/SHA256SUMS.txt).

## Remaining

The official TripoSR checkpoint is downloaded and matches its published SHA-256. The Windows dependency install is still running. The smoke run, slicer review, and physical print are pending. PATCH-065-Q will address automatic split planning when more than one axis exceeds the printer dimensions.

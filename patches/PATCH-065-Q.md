# Inserted PATCH-065-Q — preview a printer-fit split on multiple axes

The print planner can preview cuts for a closed part that exceeds the entered build volume on more than one world axis. It checks each resulting part for closure and size before offering Apply. The preview shows cut positions and dimensions. One undo restores the original scene.

## Verification

- 71/71 focused print, mesh, and UI tests passed. [CI 47649940531](https://github.com/clawahmed-web/abshdy/actions/runs/47649940531), [OCR 47649940410](https://github.com/clawahmed-web/abshdy/actions/runs/47649940410), and [Preview preview-453d3f7e3ad4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-453d3f7e3ad4) passed.
- A two-axis fixture preserved total volume. A three-axis fixture produced eight separate closed pieces that each fit. The piece-cap fixture returned no partial scene, and single-axis rotated/scaled support remains covered.
- JavaScript syntax checks passed for the web app and print planner.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-453d3f7e3ad4/SHA256SUMS.txt).

## Remaining

The planner offers up to 12 pieces and can fall back to manual cuts for complex cross-sections. The Windows TripoSR sample, slicer review, and physical printing remain open. Finish the real Windows reconstruction check before resuming original PATCH-066.

# Inserted PATCH-065-R — verify real local image-to-3D on Windows

- Fixed two Windows reconstruction blockers: skip initialization for unused background removal, and create TripoSR's per-image output directory before each reconstruction attempt.
- Windows setup now selects Python 3.10, 3.11, or 3.12 and uses the tested rembg 2.0.69 build.

## Verification

- The [upstream chair image](https://github.com/VAST-AI-Research/TripoSR/blob/107cefdc244c39106fa830359024f6a2f1c78871/examples/chair.png) reconstructed from verified official model weights on Windows with Python 3.12.3 and PyTorch 2.15.0+cpu. The runner measured 94.255 seconds on four CPU threads. The editable mesh had 9,134 vertices and 18,268 colored triangles. Its normalized dimensions were 57.24 × 51.93 × 100.00 mm. Vertex editing and whole-part recoloring passed.
- The closed model exported as STL and 3MF. The printer planner split it on X and Z into three closed pieces for a sample 46.94 × 52.93 × 82.00 mm build volume. Trimesh independently confirmed all STL pieces were closed and fit. The split 3MF contained three build items, millimeter units, and 10,943 color entries.
- The authenticated loopback API returned HTTP 200 with the same 939,293-byte OBJ (SHA-256 `409b920036301f14ca5b2c8473078b86e86f6c9f72a253ae6548e13df85f651d`). Its reported model run took 90.901 seconds on CPU.
- 25/25 focused local tests and JavaScript and PowerShell syntax checks passed. [CI 47651011704](https://github.com/clawahmed-web/abshdy/actions/runs/47651011704), [OCR 47651011683](https://github.com/clawahmed-web/abshdy/actions/runs/47651011683), and [Preview preview-bb0cbf64a7f2](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bb0cbf64a7f2) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-bb0cbf64a7f2/SHA256SUMS.txt).

## Remaining

This is one public test photo on the Windows verification host. Lenovo and phone performance, desktop slicer import, and physical printing remain to be verified. Next: original PATCH-066 local device routing.

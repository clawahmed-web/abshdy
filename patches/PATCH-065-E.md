# PATCH-065-E — safe planar hole repair

## Inserted PATCH-065-E — safe planar hole repair (CI and preview passed)

- Surface deletion now keeps face colors aligned with the remaining triangles. A new local repair action traces mesh boundary loops, rejects branching, non-manifold, self-crossing, nested, overlapping, or non-planar openings, and triangulates simple flat openings with cap faces oriented against the boundary.
- Every candidate is checked as a closed mesh before it can replace the scene. New cap faces use the part's base color; the action is one undoable edit. The UI enables it only for an invalid selected part and clearly says curved openings are not handled automatically.
- Focused mesh/editor/print/project/viewer/TripoSR UI tests passed 72/72; JavaScript syntax checks passed. GitHub CI [47617250349](https://github.com/clawahmed-web/abshdy/actions/runs/47617250349) passed Node tests, V1 backup/package verification, Android APK build, and the offline-permission check. OCR [47617250391](https://github.com/clawahmed-web/abshdy/actions/runs/47617250391) passed.
- Preview [preview-ae6bc907e0de](https://github.com/clawahmed-web/abshdy/releases/tag/preview-ae6bc907e0de) contains the Android APK, full source ZIP, and SHA-256 sums.
- Limits: curved/non-planar, complex, and nested openings are rejected safely. No browser/device review, real TripoSR inference, slicer import, or physical print was performed. Main remains unchanged; continue 3D work before OCR/chat.

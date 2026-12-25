# PATCH-065-A — paint selected 3D surface areas

## Shipped

- Added a color picker for the selected visible surface region in the 3D editor.
- Painting updates per-face material color in the editable mesh, participates in undo/redo, and persists through local project save/load.
- OBJ+MTL writes per-face materials for painted regions. STL does not store color.

## Checks and delivery

- Focused editor/project/UI/viewer/TripoSR UI tests: 58/58 passed.
- GitHub Actions [47610306406](https://github.com/clawahmed-web/abshdy/actions/runs/47610306406): Node tests, backup/package verification, Android APK build, and no-Internet-permission check passed.
- OCR workflow [47610306402](https://github.com/clawahmed-web/abshdy/actions/runs/47610306402): passed.
- Preview [preview-a747a86cca5e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-a747a86cca5e) includes the Android APK, full source ZIP, and SHA-256 sums.

## Limits and next work

The paint action colors complete source polygon faces represented by the current selection; exact single-triangle painting on a triangulated polygon may therefore paint its full face. The editor still needs more flexible printable cuts and Boolean solid operations. Model weights, real TripoSR inference, browser review, slicer import, and a physical print are not verified.

Original PATCH-065 and the V120 numbering are unchanged. Continue with 3D editing/printing work before OCR and chat.

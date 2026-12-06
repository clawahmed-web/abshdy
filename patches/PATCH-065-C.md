# PATCH-065-C — split a model into multiple printable pieces

## Shipped

- Added a one-step local operation to split a selected supported closed mesh into 2–12 separately editable pieces.
- Reuses the arbitrary plane normal from PATCH-065-B and accepts a starting offset and gap. Later planes are placed across the remaining projected span; unsafe planes are shifted away from existing vertices.
- Caps every cut, validates each output as closed before accepting the scene change, preserves existing face colors, colors caps with the part base material, and records the full operation as one undo step.
- Each part can be selected and exported as an individual STL after the existing print validation.

## Checks and delivery

- Focused mesh/editor/UI/print/project/viewer/TripoSR UI suite: 65/65 passed.
- GitHub Actions [47612847483](https://github.com/clawahmed-web/abshdy/actions/runs/47612847483): Node suite, backup/package checks, Android APK build, and offline-permission verification passed.
- OCR workflow [47612847507](https://github.com/clawahmed-web/abshdy/actions/runs/47612847507): passed.
- Preview [preview-251dbd7d8286](https://github.com/clawahmed-web/abshdy/releases/tag/preview-251dbd7d8286) contains APK, source ZIP, and SHA-256 sums.

## Limits and next work

The input must be a supported closed mesh; one operation creates no more than 12 parts and rejects an unsafe cut. No slicer import, physical print, browser/device review, or real TripoSR inference was performed. Next 3D work is reliable solid Boolean operations, then slicer validation and a real local image-to-mesh run when the model is available.

The original 120-item numbering is unchanged; this is inserted PATCH-065-C.

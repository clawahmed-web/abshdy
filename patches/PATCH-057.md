# Original PATCH-057 — direct selection and movement of 3D parts

## Implemented

- Added depth-aware selection of the visible mesh part from the 3D preview.
- Added an explicit select-and-drag mode. Dragging moves the selected part in the view plane and compensates for camera rotation; numeric X/Y/Z fields remain available for precise axis movement, with the existing rotation and scale controls.
- Added pure geometry helpers for scene picking and view-plane translation. They enforce the existing transform bounds and do not mutate the source scene.
- A successful drag creates one undo snapshot, updates the selected part, and reports when the move is complete.

## Verification

- Focused mesh editor tests passed 28/28, including front-part picking, view-plane movement, camera rotation, transform bounds, and source immutability.
- Combined mesh editor and 3D UI tests passed 34/34. `node --check` passed for `web/app.js`, `web/mesh-editor.js`, and the changed tests.
- GitHub Actions [run 47591611639](https://github.com/clawahmed-web/abshdy/actions/runs/47591611639) passed the full Node suite, backup verification, Android build, APK permission check, and preview release; OCR run [47591611619](https://github.com/clawahmed-web/abshdy/actions/runs/47591611619) passed. Release [preview-24e2c7a8d3df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-24e2c7a8d3df) includes the APK, source ZIP, and checksums.
- Browser and touch interaction have not been manually reviewed.
- TripoSR is not configured here, so no real image-to-3D inference was run. Slicer import and physical print checks remain open.

## Remaining 3D work

- Inserted PATCH-057-A adds capped plane cuts and separately validated STL parts; inserted PATCH-057-B adds undoable flat color per part and paired OBJ/MTL export; inserted PATCH-057-C adds local setup/runtime diagnostics and retries smaller CUDA extraction chunks before CPU fallback. Real TripoSR inference, semantic segmentation, per-surface painting, texture export, arbitrary Boolean add/cut, persistent projects, hole repair, and slicer/print validation remain open. The 3D Studio remains a web feature; this does not add it to the Android APK.

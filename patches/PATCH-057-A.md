# Inserted PATCH-057-A — split closed meshes into printable parts

## Implemented

- Added a local X/Y/Z plane cut for one selected closed mesh. The cut clips existing triangles, traces the boundary contour, triangulates matching caps, and returns two new independently editable scene parts.
- Kept each part's material and rotation/scale. The optional gap moves the parts apart in world millimeters, including when the source part is scaled or rotated.
- Added a safe default cut position, local-axis bounds, localized error feedback, and a separate selected-part binary STL export. The export button remains disabled unless the selected mesh passes closed-mesh validation; export validates it again.
- Added bounds scanning that remains safe up to the editor's 250,000-vertex limit.

## Verification

- Focused mesh-editor and 3D UI tests passed 38/38, including X/Y/Z cuts, independent closed output meshes, dense sphere cuts, rotated/scaled gap handling, rejection of unsafe offsets and hollow/nested contours, source immutability, and large-mesh bounds.
- `node --check` passed for `web/app.js`, `web/mesh-editor.js`, `test/mesh-editor.test.mjs`, and `test/triposr-ui.test.mjs`.
- The local full-suite command could not run because `npm` is unavailable in this Windows session. GitHub Actions [run 47594019993](https://github.com/clawahmed-web/abshdy/actions/runs/47594019993) passed the full CI workflow: 165/167 Node tests passed, 2 were skipped, Android APK build and offline-permission verification passed, and the full source package was created. OCR run [47594019932](https://github.com/clawahmed-web/abshdy/actions/runs/47594019932) passed. Release [preview-e9370ee93fda](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e9370ee93fda) includes the APK, source ZIP, and checksums.

## Limits and next work

- Only simple closed cross-sections are supported. The operation rejects hollow/nested or overlapping contours, cut positions through existing vertices, concave/non-planar polygon faces, and excessive boundary complexity. It does not provide arbitrary Boolean add/subtract or semantic separation into meaningful features.
- A closed STL is not proof of slicer compatibility. No slicer import, browser/touch interaction, or physical print has been verified.
- TripoSR source/model files are not configured here; no real image-to-3D inference was run.
- A first upload omitted the new panel markup and CSS; the full CI caught this and the follow-up commit added both before the successful run. Inserted PATCH-057-B adds undoable per-part flat colors and paired OBJ/MTL export. Next: improve local TripoSR setup/runtime checks and verify the full reconstruction path in inserted PATCH-057-C before resuming original PATCH-058. Keep the original 120 patch numbers unchanged.

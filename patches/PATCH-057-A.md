# Inserted PATCH-057-A — split closed meshes into printable parts

## Implemented

- Added a local X/Y/Z plane cut for one selected closed mesh. The cut clips existing triangles, traces the boundary contour, triangulates matching caps, and returns two new independently editable scene parts.
- Kept each part's material and rotation/scale. The optional gap moves the parts apart in world millimeters, including when the source part is scaled or rotated.
- Added a safe default cut position, local-axis bounds, localized error feedback, and a separate selected-part binary STL export. The export button remains disabled unless the selected mesh passes closed-mesh validation; export validates it again.
- Added bounds scanning that remains safe up to the editor's 250,000-vertex limit.

## Verification

- Focused mesh-editor and 3D UI tests passed 38/38, including X/Y/Z cuts, independent closed output meshes, dense sphere cuts, rotated/scaled gap handling, rejection of unsafe offsets and hollow/nested contours, source immutability, and large-mesh bounds.
- `node --check` passed for `web/app.js`, `web/mesh-editor.js`, `test/mesh-editor.test.mjs`, and `test/triposr-ui.test.mjs`.
- The local full-suite command could not run because `npm` is unavailable in this Windows session. GitHub CI and release checks are pending for this patch.

## Limits and next work

- Only simple closed cross-sections are supported. The operation rejects hollow/nested or overlapping contours, cut positions through existing vertices, concave/non-planar polygon faces, and excessive boundary complexity. It does not provide arbitrary Boolean add/subtract or semantic separation into meaningful features.
- A closed STL is not proof of slicer compatibility. No slicer import, browser/touch interaction, or physical print has been verified.
- TripoSR source/model files are not configured here; no real image-to-3D inference was run.
- Next: complete CI for this insert, then continue 3D controls with per-part color editing before resuming original PATCH-058. Keep the original 120 patch numbers unchanged.

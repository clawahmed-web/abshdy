# Inserted PATCH-027-A — select and remove a mesh surface area

Date: 2026-12-05  
State: Verified locally, in browser, and in GitHub Actions.

## Delivered

- Added drag selection for visible surface triangles in the main web 3D studio. Selected triangles are highlighted, counted, and can be cleared before applying the edit.
- Added one-step deletion of the selected mesh area. The operation changes the mesh used for OBJ export and is undoable as one edit.
- Kept add/duplicate/delete/position controls for separate parts, direct vertex editing, raise/lower/smooth brushes, and mesh refinement.
- Kept STL export blocked when the mesh has an opening; the selection panel warns that deleting a region leaves a hole.
- Selection and editing run in the browser against the local mesh. No image or mesh is sent to a cloud service by these tools.

## Verification

- Focused mesh-editor tests passed 14/14, including projection of selected triangles, removing a swept region, duplicate-selection handling, unchanged source geometry, and open-mesh detection.
- Full Node suite passed 67/67 after allowing the integration tests to open temporary loopback servers. The sandboxed attempt could not connect to 127.0.0.1; the approved local rerun passed.
- node --check passed for web/app.js, web/mesh-editor.js, and test/mesh-editor.test.mjs.
- The V1 restore drill verified 6 files / 11,774 bytes and removed its temporary restore.
- git -c core.whitespace=cr-at-eol diff --check passed.
- Browser smoke test added a box, selected two surface triangles by dragging, visibly highlighted them, deleted the region, and used undo to restore the surface. The first test exposed an SVG `hidden`-attribute bug; visibility now uses explicit attribute toggling and overlay positioning.
- GitHub Actions [run 47515819448](https://github.com/clawahmed-web/abshdy/actions/runs/47515819448) passed the Node suite, backup restore, Android build/unit checks, and APK no-Internet-permission check.

## Remaining

- Removing faces leaves an opening; STL export stays disabled until the mesh is repaired. Automatic hole repair, boolean union/cut, and splitting one generated mesh into semantic parts remain open.
- Undo history is in memory and does not survive reload. The Android app does not include this 3D studio.
- The local TripoSR model is not configured here, so no real photo-to-3D reconstruction, printer slicer check, or physical print was tested.
- Original PATCH-028 follows this inserted patch. The original 120-patch numbering and order are unchanged.

# Inserted PATCH-025-A — editable 3D scene workflow

Date: 2026-12-05  
State: Implemented and CI verified; live browser/model checks remain open.

## Delivered

- Replaced the implicit starter cube with an empty editable scene. Users can add boxes, spheres, and cylinders, then select, rename, duplicate, delete, and edit each part's X/Y/Z position, rotation, and non-uniform scale.
- OBJ imports become separate editable scene objects. TripoSR reconstruction results are appended as an editable object and kept alongside existing scene parts instead of replacing the scene.
- OBJ export applies every object's transforms. STL export combines the complete scene and remains disabled unless the resulting mesh passes the closed, consistently wound solid check.
- Clearing the source photo now keeps the generated model and all user-added parts. The local 2.5D photo relief remains clearly separate.
- Scene safety limits: 64 objects, 250,000 vertices and triangles, 20 MiB image input, position within ±1,000 mm, rotation within ±3,600°, and scale from greater than zero through 100.

## Verification

- node --test passed 56/56 locally, including the five new mesh-editor tests. The first sandboxed run was blocked from temporary loopback ports; the approved local rerun passed.
- node --check passed for server.mjs, web/app.js, web/mesh-editor.js, test/server.test.mjs, and test/mesh-editor.test.mjs.
- node scripts/restore-drill.mjs restored and verified 6 files / 11,774 bytes from 8 archive entries, then removed the temporary restore.
- git -c core.whitespace=cr-at-eol diff --check passed.
- The local machine has no npm executable, so tests were run with Node directly. GitHub Actions for PATCH-025-A has not run yet.
- GitHub Actions [run 47499809214](https://github.com/clawahmed-web/abshdy/actions/runs/47499809214) passed the 56-test Node suite, backup verification, Android unit/build, and no-Internet-permission check.

## Remaining

- This is part-level scene editing. It does not yet provide vertex/face sculpting, splitting one AI mesh into editable sub-parts, boolean cut/union tools, or a mouse gizmo for direct dragging.
- The full editor is web-only; the Android local-chat APK does not contain the 3D studio.
- The TripoSR model/server is not configured in this environment. No real image-to-3D inference, browser interaction, slicer validation, or physical print was tested.
- Next: give the owner a live local editor test and continue original PATCH-026. TripoSR inference still needs a locally configured model.


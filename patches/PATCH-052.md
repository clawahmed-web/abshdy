# PATCH-052 — editable Sphere dimensions

## Implemented

- Increased the default Sphere mesh from 24×12 to 32×16 segments (482 vertices and 960 triangles), preserving a closed, outward-wound surface.
- Added X/Y/Z diameter controls in millimeters. Editing a diameter reshapes the selected Sphere into an ellipsoid by changing its actual mesh vertices, follows existing axis scale, preserves its local center and topology, affects export, and uses the existing undo history.
- Added Arabic and English labels and UI wiring checks. Sphere controls hide when another part is selected.

## Verification

- Focused mesh editor/viewer tests passed 24/24, including exact vertex/triangle counts, scaled diameter edits, unchanged source geometry, and closed export geometry.
- Full Node suite passed 138/138 on Node 24.22.3.
- `node --check web/app.js` and CRLF-aware `git diff --check` passed.
- GitHub Actions [run 47554811963](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check. APK artifact [15947905210](https://github.com/clawahmed-web/abshdy/actions/runs/47554811963/artifacts/15947905210) expires 2026-12-12. OCR workflow [47554812024](https://github.com/clawahmed-web/abshdy/actions/runs/47554812024) passed.
- CI results will be recorded after this checkpoint is published.
- PATCH-051 CI passed in GitHub Actions [run 47553839792](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792): Node tests, backup verification, Android debug APK build, and APK no-Internet-permission check. Artifact [15947052019](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792/artifacts/15947052019) expires 2026-12-12. OCR verification [run 47553839809](https://github.com/clawahmed-web/abshdy/actions/runs/47553839809) also succeeded.

## Remaining

- Browser layout, touch use, and export in a separate mesh viewer remain unverified while the owner tests the 3D page.
- These primitive controls do not establish real TripoSR reconstruction quality or fix a tangled generated mesh. The local model, phone/laptop visual review, and slicer checks remain open.

## Next

- Continue original PATCH-053: edit Cylinder geometry and check its cap, facets, transforms, and exports.

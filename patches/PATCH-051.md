# PATCH-051 — editable Box dimensions

## Implemented

- Added numeric width, height, and depth controls (X/Y/Z, in millimeters) for Box primitives in the web 3D editor.
- Dimension edits change the selected Box's actual mesh vertices about its local bounding-box center, preserve the existing transforms and face topology, and therefore affect OBJ/STL output rather than only the preview.
- The controls follow the part's axis scale, accept 0.5–1000 mm, hide for non-Box parts, and participate in the existing undo history.
- Added Arabic and English labels and UI wiring checks.

## Verification

- Mesh editor and viewer tests passed 22/22, including scaled Box dimensions, unchanged source geometry, a closed exported solid, exact exported dimensions, unsupported shapes, and boundary values.
- Full Node suite passed 136/136 on Node 24.22.3.
- `node --check web/app.js` and CRLF-aware `git diff --check` passed.
- GitHub Actions [run 47553839792](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check. APK artifact [15947052019](https://github.com/clawahmed-web/abshdy/actions/runs/47553839792/artifacts/15947052019) expires 2026-12-12. OCR workflow [47553839809](https://github.com/clawahmed-web/abshdy/actions/runs/47553839809) passed.
- GitHub Actions results will be recorded after this checkpoint is published.

## Remaining

- Browser layout, touch editing, and OBJ/STL import in a separate viewer remain unverified. The owner is actively testing the 3D page, so no browser session was changed.
- This patch improves primitive Box editing. It does not validate real TripoSR output or repair a tangled/generated mesh; local model inference, phone/laptop visual review, and slicer checks remain open.

## Next

- Continue original PATCH-052: improve editable Sphere geometry and verify its dimensions, surface quality, and export.

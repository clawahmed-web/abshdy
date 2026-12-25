# Original PATCH-058 — local 3D project save/load

## Implemented

- Added a versioned `ABSHDY-3D-PROJECT` JSON format for scene parts, editable vertices/faces, names, primitive metadata, material properties, embedded GLB texture bytes, transforms, selected part, and undo/redo snapshots.
- Added save and open actions to the 3D Studio. The project is downloaded or read from a local file; no project payload is sent to the server or any hosted storage.
- Opening parses and validates the entire project before asking whether to replace the current scene. Cancel leaves the current scene intact; confirmation swaps in the new scene, restores bounded history, and clears temporary photo state.
- Enforced scene/texture/history limits and a 64 MiB file cap. Oldest history is discarded and reported when necessary; invalid geometry, materials, transforms, selected IDs, file versions, or texture bytes are rejected.

## Verification

- Focused mesh/editor/project/UI checks passed 48/48, including geometry/material/texture round-trip, transforms, selected part, undo/redo, history trimming, malformed project rejection, and save/load wiring.
- `node --check web/app.js` and `node --check web/mesh-project.js` passed.
- The full local Node suite was attempted but existing server integration tests could not bind/connect to loopback in this Windows environment (`EACCES`); the Windows OCR fixture helper also could not run here. GitHub Actions [47599712418](https://github.com/clawahmed-web/abshdy/actions/runs/47599712418) passed Node tests, Android APK build and offline-permission checks, and preview packaging. OCR [47599712404](https://github.com/clawahmed-web/abshdy/actions/runs/47599712404) passed.
- Preview release [preview-f4e287dd29df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-f4e287dd29df) contains the APK, full source ZIP, and SHA-256 sums.
- No real TripoSR inference, browser session, slicer import, or physical print was performed.

## Limits and next work

- A single photo cannot establish hidden-side truth; TripoSR generates an inferred full surface, not a guaranteed exact object. Validate the result in the editor and check each exported part in a slicer before printing.
- The new save/load UI still needs a real browser reload test. Next is original PATCH-059: verify image-to-mesh inference on the owner's target computer, inspect mesh quality and runtime, then keep advancing the 3D geometry and print workflow before returning to chat improvements.

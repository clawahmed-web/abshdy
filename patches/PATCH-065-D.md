# PATCH-065-D — local Boolean solid editing

## Shipped

## Inserted PATCH-065-D — local Boolean solid editing (CI and preview passed)

- Added union, subtraction, and intersection for two selected closed mesh parts. Each operation evaluates their world-space transforms, returns actual editable geometry, removes the tool part only after the result validates, preserves the source surface colors, and records one undo step.
- Added Arabic/English target and tool selectors, operation choices, clear limits for closed inputs up to 10,000 triangles per part, and localized guidance for unsupported or empty results.
- The BSP splitter samples balanced planes for denser meshes and checks output topology before changing the scene. Each result must be a closed, consistently wound mesh; disjoint intersection and invalid input are rejected without changing either part.
- Focused mesh/editor/print/project/viewer/TripoSR UI checks passed 70/70; JavaScript syntax checks passed. The full local run reported 159/212 tests passing; 53 failed in this Windows session, including loopback API tests denied with EACCES and a dependent vision-benchmark assertion. The local `npm` command is unavailable; the equivalent `node --test test/*.test.mjs` was run.
- GitHub Actions [47615808134](https://github.com/clawahmed-web/abshdy/actions/runs/47615808134) passed Node.js tests, V1 backup/source packaging, Android APK build, offline-permission checks, and Preview release. OCR workflow [47615808113](https://github.com/clawahmed-web/abshdy/actions/runs/47615808113) passed. Preview [preview-4f28a569c030](https://github.com/clawahmed-web/abshdy/releases/tag/preview-4f28a569c030) contains the Android APK, full source ZIP, and SHA-256 sums.
- Limits: each input must be a valid closed mesh with no more than 10,000 triangles. This is not a claim of slicer import, physical printing, browser/device use, or real TripoSR inference.
- This inserted patch keeps the original 120-item numbering unchanged. Next is further 3D work before OCR and chat.

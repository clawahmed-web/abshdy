# PATCH-056 — OBJ/MTL and GLB material import

## Delivered

- Added file import to the local 3D editor for one binary GLB file or one OBJ file with at most one selected MTL file.
- Kept imported GLB primitives and OBJ material groups as separate editable scene objects. The importer stages every part first and only updates the scene if all parts pass its existing scene limits.
- Parsed GLB 2.0 with one embedded binary buffer, scene/node transforms, indexed or sequential triangle geometry, and triangle strips/fans. Meter coordinates are converted to millimeters.
- Preserved GLB base-color factor, metallic and roughness factors, alpha settings, double-sided flag, material name, and supported embedded base-color image bytes. WebGL and Canvas previews render per-part base colors.
- Parsed MTL diffuse color, opacity, metallic, and roughness values. External material image paths are not fetched.
- Enforced the 24 MiB combined file limit, 64 object parts, and 250,000 vertex/triangle limits. External GLB buffers and images, unsupported extensions, sparse accessors, invalid indexes, and unsupported primitive modes are rejected.

## Verification

- Focused mesh/import tests passed 39/39, including generated GLB fixtures, material grouping, GLB meter-to-millimeter conversion, malformed headers, external buffers, invalid accessor ranges, unsupported modes, invalid alpha settings, material retention through duplication, and UI wiring.
- `node --check web/app.js` and `node --check web/glb-mesh.js` passed.
- The full local suite could not provide a pass in this managed Windows session because loopback server tests were denied with `EACCES`. GitHub CI is pending at this checkpoint.
- No browser session with a real user GLB/OBJ or printer slicer has been reviewed.

## Known limits / remaining work

- Embedded GLB image bytes remain attached to the imported material, but the preview does not map textures onto triangles. MTL image maps are not imported.
- The preview currently uses base-color factors only; it does not simulate metallic, roughness, alpha, or glTF texture-coordinate effects.
- STL export is geometry-only, as expected by STL; OBJ export still does not emit a matching MTL.
- Test fixtures are generated in the test source; external user models and slicer results still need review.

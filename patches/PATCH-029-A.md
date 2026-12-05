# Inserted PATCH-029-A — editable surface-region extrusion

## Completed

- Added a web 3D operation that raises a drag-selected triangle region as actual mesh geometry. The operation replaces the old surface patch with a raised cap and boundary walls; it is not an object-scale change.
- Added a height control in millimeters (0.5–100 mm). The requested distance is measured in world space, including when the object is rotated or non-uniformly scaled.
- Existing controls still add, duplicate, position, reshape, and delete scene parts; edit individual mesh vertices; refine and sculpt surfaces; remove a selected surface region; and undo or redo edits.
- The editor checks selection validity and mesh limits. Whole-mesh STL validation remains in force; a deleted or otherwise open region continues to block export.

## Verification

- Focused mesh-editor suite: 17/17 passed.
- Full Node suite: 72/72 passed after allowing the repository's existing tests to bind ephemeral loopback listeners.
- JavaScript syntax checks, `git diff --check` with the repository's CRLF convention, and the V1 restore drill passed; the restore drill verified 6 files / 11,774 bytes and removed its temporary output.
- Local browser smoke test used a disposable box, selected two surface triangles, extruded them by 5 mm, and observed the app report that the resulting solid remained closed. This was a test fixture, not a user model or a 3D printer test.
- GitHub Actions [run 47520070577](https://github.com/clawahmed-web/abshdy/actions/runs/47520070577) passed the 72-test Node suite, V1 backup restore, Android unit/build, and APK no-Internet-permission checks.

## Remaining 3D work

- Region extrusion does not provide general boolean union/cut, automatic hole repair, or semantic splitting of a generated object into separately editable parts.
- The web mesh editor and its controls are not yet available in Android. Actual AI reconstruction, slicer validation, and physical printing also remain unverified.
- Original PATCH-030 remains next in the 120-item sequence; this owner-requested insert does not renumber or complete any original patch.

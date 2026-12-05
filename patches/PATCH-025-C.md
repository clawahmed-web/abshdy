# Inserted PATCH-025-C — whole-surface mesh editing

Owner clarification: generated models need editing across the mesh itself. Part scaling alone, or dragging one isolated vertex, is not enough.

## Delivered in this checkpoint

- Added shared-edge mesh subdivision so coarse shapes gain actual editable surface points without opening their seams.
- Added visible-surface picking and localized raise, lower, and smooth brushes. Brush radius and strength are adjustable; the brush cursor follows the pointer.
- Added selected-triangle removal, with an on-screen warning that this opens the mesh and may make it unsuitable for printing until repaired.
- Added scene undo/redo for mesh edits, refinement, object add/remove/duplicate, and grouped transform changes. The history is in memory and does not survive a page reload.
- Existing primitive creation, part placement, OBJ import, direct vertex editing, and whole-scene OBJ export remain available.

## Verification

- `node --test test/mesh-editor.test.mjs`: 12/12 passed, including watertight subdivision, visible surface selection, localized brush behavior, OBJ changes, and open-hole detection.
- `node --test test/*.test.mjs`: 65/65 passed after allowing the integration tests to open temporary loopback servers.
- JavaScript syntax checks and `git diff --check` passed for the editor files.
- GitHub Actions and an interactive browser session have not yet verified this checkpoint.

## Still open

- Triangle deletion leaves a hole; automatic hole filling, boolean union/cut, semantic splitting of a generated model, and dense-mesh editing performance remain future work.
- Undo history is temporary. Saving and reopening a 3D project is still pending.
- No TripoSR model inference, local slicer check, physical print, Android 3D editor, or HONOR 400 Pro test is included.
- Original PATCH-028 and the rest of the original plan remain incomplete; this inserted feature does not change their order or completion count.

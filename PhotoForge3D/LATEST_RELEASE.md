# PhotoForge3D — V0.18-O Windows x64 release

[Download PhotoForge3D.exe](https://github.com/clawahmed-web/abshdy/releases/download/photoforge-build-2a648b9228de/PhotoForge3D.exe)

[Release and SHA256SUMS](https://github.com/clawahmed-web/abshdy/releases/tag/photoforge-build-2a648b9228de) · [Successful Windows and regression CI](https://github.com/clawahmed-web/abshdy/actions/runs/50474644494)

- Source commit: 2a648b9228de118cdc976b3b7b7f7ca8ea6e1ab0
- EXE size: 7,079,936 bytes
- SHA256: 905f5e9731665a383cb8c571a5b209800b8703d3069faff43f10eef3323fbb02
- Source files: 110 verified; all previous 107 retained, three added
- Regression: 176 distinct Go test/subtest names (528 PASS lines) across three runs; Python 10/10
- Native Windows: x64 build, empty/loaded startup, native scene widgets and persistence passed; Move/Rotate/Scale viewport drags, undo and Escape cancel verified in three cycles.

New: selected-object viewport gizmos with axis move handles, axis rotation rings and uniform scale handles. Dragging commits one undo transaction; Escape/capture loss cancels. Rest, hidden-object and rig guards remain active.

Limits: no rig-aware transforms, per-axis scale, snapping, local/world coordinate toggle, resizable dock panels, live AI or hardware GPU certification. See handoff/V018_O.md.

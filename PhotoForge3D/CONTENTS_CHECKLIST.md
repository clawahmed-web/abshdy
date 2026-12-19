# PhotoForge3D source reconciliation — V0.18-O

- Branch: photoforge-3d
- Source commit: 2a648b9228de118cdc976b3b7b7f7ca8ea6e1ab0
- Source files: 110; previous 107 retained, three added, no source removals.
- Added: source/scene_gizmo18.go, source/scene_gizmo18_test.go, source/scene_gizmo18_windows.go.
- Modified: scene interaction/history, main window input/drawing, outliner reset, transform UI status, native scene widget tests.
- CI: https://github.com/clawahmed-web/abshdy/actions/runs/50474644494 — success.
- Go: 176 distinct test/subtest names, 528 PASS lines over three regression runs.
- Python: 10/10.
- Native Windows: x64 build, empty/loaded startup, scene widgets, persistence fixtures, Move/Rotate/Scale viewport drags, undo and Escape cancellation passed; native scene-widget test 3/3.
- EXE: https://github.com/clawahmed-web/abshdy/releases/download/photoforge-build-2a648b9228de/PhotoForge3D.exe
- Size: 7,079,936 bytes
- SHA256: 905f5e9731665a383cb8c571a5b209800b8703d3069faff43f10eef3323fbb02
- Release: https://github.com/clawahmed-web/abshdy/releases/tag/photoforge-build-2a648b9228de
- Exact Git blob inventory: V018_SOURCE_GIT_BLOBS.txt
- Not certified: rig-aware transforms, per-axis scale, snapping, local/world coordinate modes, GPU performance, live AI inference, full resizable dock UI.

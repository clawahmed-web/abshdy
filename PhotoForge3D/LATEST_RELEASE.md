# PhotoForge3D — V0.18-P Windows x64 release

[Download PhotoForge3D.exe](https://github.com/clawahmed-web/abshdy/releases/download/photoforge-build-bd0965e147f2/PhotoForge3D.exe)

[Release and SHA256SUMS](https://github.com/clawahmed-web/abshdy/releases/tag/photoforge-build-bd0965e147f2) · [Successful Windows and regression CI](https://github.com/clawahmed-web/abshdy/actions/runs/50475374717)

- Source commit: bd0965e147f29fc08963ebfb7e47dd4b1277c48b
- EXE size: 7,087,104 bytes
- SHA256: ccbc357541c9477a6b6ac5c64bda3670ee6e2d6534bc791439fdc953e83a1395
- Source files: 110 verified; five existing files updated, no source removals/additions
- Regression: 178 distinct Go test/subtest names (534 PASS lines) across three runs; Python 10/10
- Native Windows: x64 build, empty/loaded startup, three splitter drags, reset, scene gizmos, undo/cancel, quick tools and persistence passed in three cycles.

New: persistent resizable left/right/top panels, responsive minimum viewport width and automatic migration from version-1 layout preferences to version 2.

Limits: free-form tab docking, detached panels, GPU benchmark and live AI inference remain pending. See handoff/V018_P.md.

# PhotoForge3D — V0.18-N Windows x64 release

[Download PhotoForge3D.exe](https://github.com/clawahmed-web/abshdy/releases/download/photoforge-build-434d1861a67b/PhotoForge3D.exe)

[Release and SHA256SUMS](https://github.com/clawahmed-web/abshdy/releases/tag/photoforge-build-434d1861a67b) · [Successful native Windows and regression CI](https://github.com/clawahmed-web/abshdy/actions/runs/50472278116)

- Source commit: 434d1861a67b8d11c10b5e64dc4ebf8f2606af6c
- EXE size: 7,049,728 bytes
- SHA256: 342b73d221621a06f3fe3a9b53f13340a2f8624ff6f3064f9b696478b9e10c59
- Source files: 107 verified; all previous 105 retained, five updated and two added
- Regression: 173 distinct Go test/subtest names (519 PASS lines) across three cycles; Python 10/10
- Native Windows: x64 build, empty/loaded startup, scene widgets and quick workflow three cycles, persistence fixtures and preview checks passed

Usability additions: visible generation method cards, basic/advanced tool shelf, named color cards and whole-model fill, keychain ring primitive, and a shape-only/photo-layer fallback when the public 360s AI GPU request is rejected.

Limits: live cloud AI inference, hardware GPU rendering/performance, physical desktop visual review, rig-aware transforms and complete dockable UI are not certified. See handoff/V018_N.md.

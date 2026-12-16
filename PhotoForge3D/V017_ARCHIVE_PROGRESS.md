# Local V0.7 progress
Baseline V0.5: patches 001–004; V0.6 one-click runtime preparation hotfix. V0.7 prioritizes color-layer work before remaining geometry roadmap at user request. 42 Go tests passed, 8 added for layers. Windows x64 cross-build successful. Full roadmap not completed; no new numbered completion claim until changes are reconciled on GitHub. See RELEASE_v07.txt for exact behavior, tests, limitations and blockers. Next: real neural texture-only generation for existing mesh, editable AI material layers, opacity and pixel masks, clone, smart seam smoothing. Do not regress the one-click runtime or existing mesh generator.

## V0.9 local milestone
53 Go tests passed, 5 Python tests passed; Windows x64 cross-build. Added separate surface UV material, donor transfer preserving geometry, mask/visibility/deletion, optional bake and clear old colors. No live AI or Windows test. Existing dedicated AI texture-only endpoint and automatic semantic segmentation remain unimplemented. Numbered 200-patch plan remains unreconciled with GitHub.

## V0.11 local Modeling Studio
See RELEASE_v011.txt and go_test_v011.log for implemented tools, test evidence and limitations. The numbered GitHub milestone remains 004/200 until baseline and actual subsequent source are synchronized.

## V0.12 Advanced Modeling
Eight new top-level Go tests; 77 total passed, 3 repeated suites passed, 5 Python bridge tests passed, Windows x64 cross-build successful. See RELEASE_v012.txt. Git direct DNS unavailable; numbered remote milestone not advanced. Windows runtime and live AI remain unverified.

## Local V0.13 — Precision Modeling
86 Go tests passed, repeated 3 times; 5 Python bridge tests passed; Windows x64 cross-build. See RELEASE_v013.txt. New precision.go, boolean_voxel.go, precision_windows.go, precision_test.go and changes to main_windows.go/modeling_windows.go. GitHub connector uploaded Boolean and precision engine source; full baseline and UI sync still outstanding (direct Git DNS unavailable). No new numbered milestone verified remotely.

## V0.14 Surface and Scene Studio
Nine new Go tests, total 95 cases x3 (285 passes); 5 Python bridge tests passed; Windows x64 cross-build. Added feature perimeter, planar section cut, separated convex batch bevel, base UV island transforms, triangle atlas, connected shell list and solid RGB material, exact separated-solid Boolean and 96-grid overlapping Boolean with workload guard. See RELEASE_v014.txt. GitHub engine/test commits: 86a784b182b2372657d03434004ada0d7f4d080d, a07f061444b68b0aa6e4d2c94a0454ef8aaade3a, 1bbc0274a629ec1bf5f22a7f7391e9e567c81bf6, 63be581dab5f16675be621069758ef5ed6ee3e0f. Full baseline and Windows integration still not synced; numbered remote milestone 004/200. Next: rendering/material system, scene hierarchy, rigging and animation, exact overlapping Boolean and neural texture-only pipeline.

## V0.15 local release
Rig, rotation animation, scene state, lighting and rendering added over V0.14. 105 Go tests x3, 5 Python tests, x64 EXE built. See RELEASE_v015.txt. GitHub engine/lighting helper/tests uploaded; full baseline and UI still not synchronized. No Windows runtime or live AI verification.

## V0.16 local release
Advanced Studio: bounded IK, two-influence weight editing, rotation graph and key movement, PNG sequence export, extra lights and scalar finish layers, texture cache and optimized projection, experimental optional existing-mesh Hunyuan Paint integration with full triangle correspondence and rejection safeguards. 115 Go tests x3 = 345 passes; 8 Python mock/import tests; Windows x64 GUI cross-build. See RELEASE_v016.txt. No Windows runtime or real AI inference. Remote source sync partial; numbered milestone stays 004/200 pending reconciliation. Next: synchronize baseline/UI, validate GPU paint using actual reference, semantic regions, joint constraints and true PBR maps, animation GLB and performance benchmarks.

V0.17 local: recovery, named manual face masks, joint limits, skeletal GLB and optional FFmpeg MP4, map bindings for animated GLB, directional self shadows and benchmark. 125 Go tests x3 and 8 Python tests. See RELEASE_v017.txt and logs. Full remote source synchronization and Windows/live AI tests pending.

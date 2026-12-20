# V1.0 — 200 additional patches above V0.4
001–020 repair, cut/cap, surface picking, local reshape, seam relaxation, brush preview, selection, masking, hole and manifold validation.
021–035 sculpt brushes and falloff, symmetry, local transforms, smoothing and deformation.
036–050 clone, placement, transforms, surface snapping, safe merge and seam repair.
051–075 non-destructive texture layer stack; per-layer UV transforms (drag, scale, rotate), visibility, opacity, masks, erase, reproject, optional explicit bake, project persistence, export.
076–090 mesh edit tools and topology.
091–105 Blender-inspired interface, outliner, properties, gizmos and shortcuts.
106–120 AI generation, local/cloud choices, robust errors, preserve high-quality geometry and full color.
121–130 multiple reference angles and alignment.
131–140 create primitive meshes, modeling from scratch.
141–150 materials and lighting.
151–160 cameras, rendering, turntable.
161–170 rigging and animation.
171–180 3D printing preparation.
181–190 save, import, export, recovery.
191–195 resource and performance optimization.
196–199 regression, packaging, functional Windows QA and release preparation.
200 final multi-device compatibility, hardware performance benchmarking, resource tiers, fallback validation and final release acceptance.
Each range is a target, not evidence of completion. See PROGRESS.md for actual state.

## Owner decision — final cross-device acceptance (2026-12-17)
RTX 3050 4GB is a development/reference machine, not a minimum requirement or exclusive target. Target Windows x64 PCs and laptops across supported Intel/AMD CPUs, NVIDIA/AMD/Intel graphics (integrated and discrete), different RAM/VRAM tiers, and CPU-only fallback. Do not promise universal hardware support; establish supported OS/driver versions and measured minimum/recommended requirements from evidence.
Move the comprehensive real-device GPU benchmark, driver/device compatibility matrix, low-memory stress testing and final optimization/acceptance to Patch 200, after all planned tools/features are implemented. Include clean installs, automatic hardware selection, fallback on unsupported graphics, and separate capability requirements for optional local neural models. Retain three regression runs, applicable functional tests, Windows build/startup checks and per-patch GitHub release gates throughout development. Fix known correctness/crash defects when discovered; do not postpone them. Do not require the owner to test the RTX 3050 now to unblock development. No scheduled task.
Next development increment after V0.18-H: V0.18-I loaded textured fixture functional regression and workspace/outliner improvements as feasible; the broad hardware benchmark is deferred to Patch 200. This is a sequencing decision, not an assertion of completed compatibility.


## Owner-approved competitive expansion (2026-12-17)
500-patch roadmap approved. Original 001–200 foundation preserved; Patch 200 remains initial hardware compatibility/performance gate. 201–300 advanced AI, 301–400 professional studio, 401–500 competitive workflows and release evidence. Read ROADMAP_500.md, QUALITY_STANDARDS.md, COMPETITOR_BENCHMARKS.md. Numeric quality thresholds are proposed engineering targets, not achieved metrics. Competitor measurements NOT RUN. Continue the V0.18 lettered feature sequence independently of roadmap numbering; current next increment after V0.18-P is V0.18-Q. Do not reset or fabricate numbered patch counts.


## V0.18-Q — Dockable workspace panels and keyboard navigation (implementation scope)
- Continue from V0.18-P; do not reset patch numbering or replace the 500-patch roadmap.
- Deliver a true tabbed panel-group model for the existing inspector pages, with active tab state independent of the underlying workspace; preserve existing panels and project files.
- Add keyboard navigation and accessible focus order for panel tabs, workspace switching and existing controls; keep Ctrl+1..8 and Ctrl+Shift+1..6 mappings conflict-free.
- Persist only user layout state in the existing runtime layout file, versioned and migrated; never write UI state into .pf3d model data.
- Use native Windows message tests for the actual tab/focus interactions, and regression-test the Linux-independent state model.
- Acceptance requires three Go test executions, Python bridge tests, Windows x64 build, native empty/loaded startup and actual native panel input tests. Do not claim free-form detached windows unless implemented and tested.
- GPU hardware performance, live AI inference and broad cross-device certification remain NOT RUN and stay assigned to Patch 200 / later quality gates.


### V0.18-Q implementation checkpoint — 2026-12-20
Accepted: two simultaneous side-by-side dock columns with focused two-group visibility window, group-specific tab/content input routing, Split/Move focus correctness, workspace-to-dock active-page synchronization, inter-group drag and same-group reorder. CI 50598757327 passed all Linux/Windows/native checks across three cycles; Windows artifact 17355061853 (SHA-256 13eb97819918862dc503589960d876c70e73f4dfd431ff9475aea6fd8d863e04).

Next Q increment: resizable per-column widths persisted in layout18.json. Keep .pf3d untouched. Floating/detached windows remain unimplemented and must not be claimed until separately built and tested. Current two-column view threshold is 1040 px client width; narrower layouts fall back to one visible inspector group.


### V0.18-Q adjustable dock widths — accepted
Per-group widths are persisted in layout18.json (default 250 px, bounds 240–400 px), with migration for prior v3 files lacking the field. The visible inter-column divider resizes adjacent groups and persists the change; .pf3d remains untouched. Native resize and layout round-trip/migration tests pass.
CI 50599551147 passed Go x3, Python bridge, Windows x64 build, native GUI smoke, and loaded-project/widget/persistence suite across three cycles. Artifact 17355246456; SHA-256 f137a66d51a5a35396fe9554c2e601bb805238d6d55e387db055bdb4892b759b.
Remaining: expand total dock-area resizing range, improve navigation across >2 groups, and implement floating windows only as a separately tested feature.


### V0.18-Q outer dock resize and direct tab drop — accepted
The outer Inspector edge splitter adjusts total dock width proportionally while preserving a 320 px viewport minimum; the internal divider redistributes group widths. Tabs can be dropped directly before/after a tab in another visible group. Preferences remain in layout18.json; .pf3d is untouched.
CI 50600178779 passed Go x3, Python bridge, Windows x64 build, GUI smoke, and native loaded-project/widget/persistence suite across three cycles. Artifact 17354884951; SHA-256 aaf43648915ccc761d31ff7b22d24a74b85400fe85e21447ae6c00c9e41556b7.
Remaining: multi-group visibility/navigation beyond two simultaneous columns, width ergonomics, and floating windows as separately tested features.


### V0.18-Q scalable multi-group navigation — accepted
Previous/Next group controls replace cramped numbered selectors; a current-group index/total is shown. The two-column visible window always contains the focused group and scrolls across a three-group native test. Tabs can be dragged from either visible column and dropped directly before/after another tab.
CI 50601484718 passed Go x3, Python bridge, Windows x64 build, GUI smoke, and loaded-project/widget/persistence suite across three cycles. Artifact 17356410336; SHA-256 21a77bf2849e7ea6f7ca995213d40735ed1bf0b115569d59ae709d96a99258fd.
Next: investigate native detached/floating inspector windows and their ownership, focus, close/re-dock, and persistence lifecycle. Keep layout preferences in layout18.json and .pf3d unchanged.


### V0.18-Q native floating inspector — accepted
Float detaches the focused tab into an owned Win32 window rendering the same inspector controls. Dock button and title-bar close reattach it. Detached state persists in layout18.json; app shutdown preserves it and startup recreates the window. Failed restoration safely re-docks. The model currently permits one floating group/window, with at least one docked group always retained. .pf3d is unchanged.
CI 50603058403 passed Go x3, Python bridge, Windows x64 build, GUI smoke and native loaded-project/widget/persistence tests across three cycles. Artifact 17356722042; SHA-256 c075fbdb4dd5ab20be1eb1cae60df4d64e9477297cbdf549b50b57439d5f026c.
Next: isolate per-window button/input/HWND state and support multiple floating inspector windows/tabs; then verify close, re-dock and startup restoration for several windows.

# Professional quality gates

All numeric thresholds below are initial engineering targets, not measured results or promises. Freeze fixture versions, hardware, model versions, settings, seeds and evaluation code before comparison. Record median and tails, failures and exclusions. A missing measurement is NOT RUN, never PASS.

| Dimension | Proposed acceptance threshold / evidence |
|---|---|
| Functional regression | All existing and new tests pass on three independent executions; no skipped required tests or hidden failures |
| Project integrity | 100% exact geometry/UV/index preservation for non-destructive operations; save/load canonical equivalence on 50 versioned fixtures |
| Geometry | On 30+ licensed reference meshes with known scale: median normalized symmetric Chamfer distance <= 0.03 of bounding-box diagonal; silhouette IoU >= 0.90 across held-out views; report both tails and failures |
| Texture | On 30+ controlled textured assets: median CIEDE2000 <= 8 in aligned known-visible regions under fixed lighting; report per-view coverage and seam error; no claim about unknown surfaces without ground truth |
| Segmentation | On 30+ annotated assets: macro IoU >= 0.80 for supported labels, report per-class precision/recall and abstentions |
| Editing | 100% untouched-region vertex/index/UV equality for explicitly geometry-preserving edits; 100% undo/redo restoration on deterministic fixtures |
| Rig/export | 30+ representative assets import successfully into pinned Blender and one target game-engine version; no invalid skin indices, NaN transforms or missing required textures; deformation reviewed separately |
| Stability | 100 scripted open/edit/save/reopen/close cycles per supported reference tier without crash or data loss; forced-close recovery test |
| Performance | At Patch 200 measure p50/p95 viewport frame time, peak RAM/VRAM, generation latency and failures by asset size; initial aspirational target p95 <= 33.3ms for a defined 100k-triangle textured viewport on a recommended GPU tier, not on every device |
| Usability | 10+ consenting representative users, >=90% completion of five defined core tasks without developer intervention; record time and error rate |
| Privacy/license | Explicit cloud-upload consent, no secret keys or private photos in repository, dependency/model license inventory; unresolved distribution restrictions block relevant release |

## Acceptance states
IMPLEMENTED: code present; FUNCTIONAL VERIFIED: scoped tests passed; QUALITY VERIFIED: defined representative dataset thresholds met; COMPETITIVE VERIFIED: controlled comparable benchmark completed; BLOCKED/NOT RUN: evidence missing. Maintain separate states. A passing empty-project GUI smoke test is not proof of widget behavior, AI quality or real GPU performance.

## Milestones
200: initial supported-device matrix and foundation performance; 300: AI evaluation; 400: studio workflow evaluation; 500: expanded release acceptance and competitive evidence. New features between 200 and 500 must be regression-tested on supported tiers when resources allow; no blanket compatibility claim. If targets fail, remediate or explicitly narrow scope with owner review.

# PhotoForge3D — owner-approved 500-patch competitive roadmap

Approved 2026-12-17. Continue from verified V0.18-J (code dabbc0ecd5f61acb251635d4bccfde440e7bb1d5; CI 50095981668). No restart, branch migration or removal of existing features. Version-letter increments remain separately tracked; do not invent numbered completion counts. Patch numbers are work packages, not proof of quality.

## Foundation 001–200
Original ranges in PATCH_PLAN.md are retained. Patch 200 is the first comprehensive hardware compatibility and performance acceptance milestone for the foundation, not the final 500-patch release. Regression and functional Windows tests remain mandatory each increment. No dependence on the owner's RTX 3050 before Patch 200.

## Advanced AI 201–300, professional studio 301–400, competitive development 401–500
| Range | Deliverable group |
|---|---|
| 201–210 | AI engine contracts, capability registry, licensing and reproducibility |
| 211–220 | Local/cloud adapters, cancellation, model availability and privacy consent |
| 221–235 | Single-image geometry, silhouette accuracy, scale and topology repair |
| 236–250 | Multi-view alignment, camera calibration and occlusion consistency |
| 251–265 | Neural texture fidelity, seam handling, PBR maps and unseen-surface uncertainty |
| 266–280 | Semantic segmentation, masks, region correction and confidence |
| 281–290 | Geometry-preserving AI editing, prompt-controlled local changes and undo |
| 291–300 | AI quality evaluation, model selection and competitive generation benchmark |
| 301–315 | Scene graph, object transforms, parenting and collections |
| 316–330 | Precision modeling, bevel, boolean, remesh and topology tools |
| 331–345 | Sculpting, multiresolution, brush quality and retopology |
| 346–355 | UV islands, packing, painting, material nodes and baking |
| 356–365 | Physically based rendering, lights, cameras and color management |
| 366–380 | Rigging, constraints, IK, skin weights and animation editing |
| 381–390 | Game-ready exports, LOD, collision, coordinate and material interoperability |
| 391–400 | Professional workspace usability, recovery, project validation and studio evaluation |
| 401–415 | Unified AI-to-edit workflow and non-destructive correction |
| 416–430 | Task-aware generation engine selection, quality/cost controls and provenance |
| 431–445 | Original assistive editing tools and repeatable workflows |
| 446–460 | Batch processing, extensibility, documented APIs and project portability |
| 461–475 | Reliability, security, dependency/model licenses and distribution |
| 476–490 | Controlled competitor trials, user studies and regression remediation |
| 491–499 | Release candidates, accessibility, support docs and final expanded device matrix |
| 500 | Competitive release gate: publish evidence, supported features, limitations and requirements |

Before each range, decompose into individually testable work packages with explicit deliverables and dependencies. Each code patch has its own commit, three Go regression runs, applicable Python/integration tests, native Windows checks, release artifact and handoff. Fix failures before acceptance. Never count an unimplemented or blocked capability as completed. Keep GPU/AI claims restricted to measured execution.

## Product positioning
Compete on selected AI-to-edit workflows: controllable geometry-preserving correction, regional color editing, local/cloud flexibility, and game-ready outputs. Blender is the professional editing reference; Meshy and Tripo are AI asset workflow references. Do not promise universal superiority. See QUALITY_STANDARDS.md and COMPETITOR_BENCHMARKS.md. Targets are provisional engineering goals until baselines and test resources exist.

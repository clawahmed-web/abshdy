# Competitor benchmark protocol

References: Blender (editing/rendering/export), Meshy and Tripo (image-to-3D generation/texturing). No current competitor scores collected yet. Record actual product/model version, date, subscription tier, available features, permitted inputs and usage terms at execution. Do not reproduce proprietary code, weights or private datasets.

## Fair comparison matrix
| Task | Comparison | Metrics |
|---|---|---|
| Single image to textured asset | Meshy, Tripo, PhotoForge | success rate, silhouette IoU, normalized Chamfer where ground truth exists, held-out view fidelity, time, cost |
| Multi-view reconstruction | supported engines only | same input views and output budget, unseen-view geometry/texture metrics |
| Local region correction | all supported tools | edit completion, untouched geometry/texture preservation, undo fidelity, elapsed time |
| Manual modeling/UV/materials | Blender and PhotoForge | predefined tasks, output validity, completion time, user errors |
| Rigging/export | supported tools | import success, deformation defects, skin validity, cleanup time |
| Offline workflow | local-capable tools | capability availability, network independence, peak RAM/VRAM, runtime |

Use 30+ licensed synthetic/real-reference assets per major automated evaluation (humanoids, animals, props, hard surfaces, thin features), split development/held-out fixtures. Never train or tune on held-out set. Run stochastic generators three independent trials per asset using fixed supported settings; record failed outputs as failures. For timed workflows use same hardware, resolution, triangle/texture budget where supported, distinguish cloud latency from local compute, include setup and cleanup, report price per successful asset. Report unsupported features as N/A, not zero-quality results. Publish paired medians, p95, sample counts and confidence intervals where defensible. Blind review of held-out views by consenting reviewers where subjective realism matters.

A superiority claim must specify task, version, metric, test cohort and uncertainty. Target >=10% improvement in a predefined primary metric versus the selected comparator with paired evidence and no unacceptable degradation in mandatory quality gates. Do not claim overall superiority from a single benchmark. Baseline competitor runs remain NOT RUN; budget, licenses, compute and evaluation fixtures require provisioning. No paid service purchases authorized by this roadmap.

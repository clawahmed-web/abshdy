# Autonomous development handoff — Crossing / Khaled

Last reviewed branch head before this handoff: `ebe747883de4635112d2ee18bf9e211bc0697e63`.

## Scope and invariants
- Work only in `Crossing-Unreal/` on branch `crossing-unreal`.
- Do not alter the user's story, canonical route decisions, or legacy game branch.
- Never promote a character candidate automatically. Do not import Khaled into the live Unreal project until visual, texture, skeleton, animation, and PIE gates pass.
- Do not describe standalone tests or a successful Blender process as full patch acceptance.

## Confirmed workstation evidence
- User's Blender: 4.0.2 at `C:\\Program Files\\Blender Foundation\\Blender 4.0\\blender.exe`.
- Latest supplied run `Run-20261219-115540-850576`: all 12 launcher steps passed, including seven texture downloads, five character stages, eight renders, FBX export, and 12 Khaled motion exports.
- Candidate outputs: `Khaled_Candidate.fbx`, `Khaled_Candidate.blend`, and 12 motion FBXs. CandidateReport and Review.json both correctly retain review-required/unapproved state.
- The eight actual PNGs were extracted from the user's RAR and passed the new PNG integrity validator.
- The first export is NOT texture-complete: its Blender log reports seven failed embed attempts against stale `D:\\temp\\Humans\\...` paths. The seven source TGAs were present locally. The new exporter relinks image datablocks to local maps, reloads/packs them, and requires both map names and a 256-byte sample of each actual TGA inside the FBX.
- Visual defects in the actual renders: original polo collar/sleeves remain visible, the open vest leaves a large chest gap, and the dark hair shell reads as a cap over the original hair. Khaled is not accepted. No Unreal files were modified.

## Current source changes
- `Tools/validate_khaled_review.py`: checks exact eight renders, PNG CRC/decompression, dimensions, visible subject occupancy and view-specific framing; writes ReviewIntegrity.json with approved=false.
- `Tools/test_validate_khaled_review.py`: seven regression tests, including side-profile framing.
- `Tools/export_khaled_candidate.py`: seven-map inventory, local image relinking, reload/pack, strict embedded-byte verification, Export.json provenance.
- `Tools/test_khaled_export_preflight.py`: five tests for missing/empty maps and embedded payload validation.
- `Docs/KHALED_WARDROBE.md` and `PROGRESS.md` document actual evidence and limitations.
- Last local regression run: 12/12 tests passed; Python syntax compilation passed. Actual eight PNGs passed the integrity gate. Blender exporter rerun and Unreal remain untested.

## Exact next sequence
1. Inspect original FBX mesh/material organization in Blender and isolate the existing modern shirt/hair contribution without deleting or damaging the base rig, face, or skin.
2. Correct the tunic/vest coverage and hair silhouette in separate reversible candidates; preserve source meshes and add explicit report fields for which original parts are hidden/replaced.
3. Re-run Blender review and render integrity. Compare all eight views; do not export if the garment still exposes the modern polo or the hair still looks like a cap.
4. Re-run the texture-corrected exporter. Require all seven embedded byte probes to pass and verify Export.json hashes.
5. Inspect all 12 motion clips for foot contact, clipping, orientation, and skin deformation. Do not infer quality from successful FBX writes.
6. Only after art and motion review, import into UE5.9 staging, create/validate the Khaled appearance profile, compile and run OpeningDemo PIE tests, then package/test Windows. Android remains later.
7. Continue remaining 100-patch plan in numerical order; existing progress batches are partial source work, not accepted patches.

## Acceptance status
- Fully accepted patches: 0/100.
- OpeningDemo has a previously user-confirmed local runtime launch; that does not accept the remaining 100-patch plan.
- Khaled: exported candidate, visual review required, texture correction pending workstation rerun, not imported into Unreal.
- Next unavoidable external execution dependency: Blender 4.0.2 on the user's Windows workstation; UE5.9 acceptance must then run on the workstation as documented.

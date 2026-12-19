# Khaled provisional wardrobe
Original procedural fantasy open vest and waist sash. OBJ + MTL are committed source geometry, not a render, finished character, or Unreal asset. The teal cloth, brown trim and sash are provisional design defaults; no story/character identity changes. Geometry checked in JavaScript: 718 vertices, 716 quads, 1432 consistently oriented manifold edges, positive enclosed volume and deterministic generation. No Blender fitting or visual acceptance executed.

Run from Crossing-Unreal:
```
node Tools/verify_khaled_wardrobe.cjs --verify
blender --background --python Tools/stage_khaled_wardrobe.py
```
The Blender script imports the original rig, fits the garment using pelvis/neck/shoulder landmarks, stages an approximate three-bone skin blend and flat materials, and saves a separate candidate .blend. It preserves the original FBX and body. Review facing, intersections with the original modern clothes, dimensions, deformation, material UVs and silhouette. No UV texture, final body replacement, final face/hair, cloth simulation, engine import, or approved appearance is claimed. Do not promote without review. Blender API compatibility remains untested.

## Reversible facial customization
Run `python Tools/test_khaled_face_policy.py` and, after staging the wardrobe, `blender --background --python Tools/stage_khaled_face.py`. The new script stages bounded jaw and cheek morph candidates on a separate blend file; uses facial rig landmarks and skin weights, excludes eyeball-weighted vertices, preserves existing relative keys and rejects shared mesh data or existing candidate keys. Both new keys default to zero, so appearance stays unchanged until review. Five Python unit tests executed successfully, including 68,921 sampled positions (137,842 vector bounds checks). Blender fitting, hair customization, face silhouette and Unreal morph export are not verified. This is a reversible design candidate, not final art.

## Short hair candidate
Added original closed short-hair shell with variable hairline and subtle ridges, 514 vertices, 544 faces and 1056 consistently oriented manifold edges. Run `node Tools/verify_khaled_hair.cjs` and then `blender --background --python Tools/stage_khaled_hair.py` after staging the face. The script fits the candidate using eye span and head orientation, assigns head weights and a provisional dark brown material, saves a separate .blend, and hides the candidate in viewport and render until review. Original hair remains intact; it may be integrated with body geometry and must be inspected before enabling the candidate. No hair cards, strands, UVs, final silhouette or actual Blender/UE execution claimed. Geometry and determinism checks ran in JavaScript.

## Lower wardrobe candidate
Original separate trouser-leg and boot shells (four components) in Khaled_Lower.obj with linen/leather/sole/trim palette. Geometry validator executed in JS: 1248 vertices, 1248 quads, 2496 consistently oriented manifold edges, positive volume and deterministic source. Run `node Tools/verify_khaled_lower.cjs`, then `blender --background --python Tools/stage_khaled_lower.py` after the hair stage. The script is intended to fit each leg from thigh, knee, ankle and toe landmarks and assign approximate three-bone weights, preserving all prior clothes and hiding candidates until reviewed. These are simple shells, not final tailored trousers (no crotch joining), footwear, UV textures or approved art. No Blender or Unreal execution or visual check performed.

## Integrated character workstream
Use `python Tools/build_khaled_integrated.py --blender <path-to-blender> --start-animation` to stage all five character steps and then start the full six-role retarget batch without repeated manual commands. It refuses existing output, checks exit codes and generated files and preserves the original body. New accessory OBJ/MTL, candidate planar UVs and procedural surface detail. All seven wardrobe objects remain hidden until review; the face keys remain inactive. The separate candidate is not the final appearance or a packaged game. Existing modern clothing, intersection correction, real UV unwrapping/texture baking, reviewed skinning and Unreal import still need engine/art validation.

Independent JS geometry checks executed on all four committed wardrobe sources: 2544 vertices, 2556 faces, 5080 oriented manifold edges, 15 named pieces. The Blender batch and UE profile check are source only, not executed in this environment.


## Review-render integrity gate (P020 support; not visual approval)

After a successful `--render-review` run, execute:

```powershell
python Tools/validate_khaled_review.py --review-dir Saved/KhaledIntegrated/Review
python -m unittest Tools/test_validate_khaled_review.py -v
```

The validator verifies the exact eight Reference/Candidate × Front/Left/Back/Right records, PNG chunk CRCs and decoded pixels, 900×1100 dimensions, visible subject occupancy and framing. It writes ReviewIntegrity.json with per-image SHA-256 and bounds. The status is deliberately `render_integrity_passed_visual_review_required`; it cannot judge realism, clipping against the original clothes, face quality, skinning, animation, or approve the character. Human visual review and UE import/PIE checks remain mandatory.

Executed locally on synthetic PNG fixtures: 7/7 Python unittest cases passed (complete manifest, missing view, forbidden approval flag, bad dimensions, corrupt CRC, undersized framing and narrow side-profile acceptance). Python syntax compilation passed. No Blender render or Unreal test is claimed by this gate.


## FBX texture relinking correction (export integrity; visual acceptance pending)

The first workstation export log showed seven valid downloaded TGA maps but Blender FBX export attempted to embed them from stale upstream absolute paths under `D:\\temp\\Humans\\...`, producing seven "embedding file failed" warnings. The candidate FBX was therefore not accepted as texture-complete.

`Tools/export_khaled_candidate.py` now copies the seven pinned maps beside the export, finds matching Blender image datablocks by filename, relinks each image to the local copy, reloads and packs it, refuses missing/unmatched maps, then exports with COPY/embed_textures. It verifies both each expected map name and a 256-byte sample of the actual TGA payload inside the exported FBX (filename-only references are rejected), and writes per-map SHA-256 provenance to Export.json. It remains an unapproved candidate and does not modify the game.

Run from Blender 4.x:
```powershell
blender --background --python-exit-code 1 --python Tools/export_khaled_candidate.py -- --input <Review/Khaled_Review.blend> --out <Export/Khaled_Candidate.fbx> --textures <ThirdParty/Rocketbox/Khaled/Textures>
python -m unittest Tools/test_khaled_export_preflight.py -v
```

Executed locally: 5/5 texture-inventory and embedded-payload fixture tests passed; Python syntax compilation passed. Blender's image relink/pack and FBX embedded-payload checks still require a workstation rerun. The existing export's warnings are confirmed in its actual log; no texture-complete FBX is claimed until the new Export.json and log pass.


The render-integrity gate was run against the actual eight PNG files from the workstation RAR, not only synthetic fixtures. It initially rejected the narrow side-profile framing; the gate was corrected to use a 12% minimum width for left/right profiles and 18% for front/back. Re-run result: all 8 actual images pass file integrity, dimensions, visible-subject and framing checks. This remains explicitly not an art-quality or character approval.


## Non-destructive original source mesh audit
`Tools/inspect_khaled_source.py` imports the original Rocketbox FBX in a clean Blender scene and records every mesh's name, material slots, vertex/polygon counts, vertex groups, armature binding, world bounds and dimensions. Name/material classification is only a hint; the script explicitly warns against hiding or deleting source meshes from heuristics alone. `build_khaled_integrated.py` now runs this audit automatically before the five candidate stages and validates the JSON result. This is intended to identify the original polo/hair mesh precisely before a reversible visibility correction. Four unit tests were added; five direct classification assertions passed locally. Actual Blender import/audit is pending the next workstation run.


## Workstation rerun — Blender argument-forwarding failure fixed
The 2026-12-19 workstation screenshot showed all eight texture files downloaded and verified, then the source audit exited before FBX import because Blender delivered script arguments without the expected `--` separator. The inventory script previously discarded every argument when that separator was absent. Updated it to accept both the standard separator form and legacy direct arguments after `--python`/`-P`, and added four regression tests. Local argument-forwarding regression run: 3 representative Blender command forms passed. The workstation's source audit has not yet rerun; no source mesh data or art changes are claimed.


## Second workstation rerun — nested wrapper argument bug
The next user screenshot reproduced the same parser error despite the previous patch. Inspection of the actual command line exposed the missing case: the launcher invokes `blender_script_runner.py`, which then forwards `inspect_khaled_source.py` as the first argument after Blender's `--` separator. The audit parser was still consuming that script filename as an option, so argparse never saw `--input`/ `--out`. Reworked the parser into a testable `blender_script_arguments()` helper that removes the forwarded target-script filename and handles direct `--python`/`-P` calls. The updated source is committed; the user's workstation must replace the old extracted script and rerun. No FBX audit has yet completed.


## Export-stage failure — stale Blender image datablock
The workstation completed clone, checkout, texture verification, source mesh audit/review, all five character staging steps, render review, and review-integrity checks. Export then stopped at `m002_head_specular.tga`: Blender's existing image datablock failed on `image.reload()`. The exporter now loads a fresh image datablock directly from the copied texture file, validates decoded pixel dimensions, packs it, and remaps existing material users before removing the stale datablock. This avoids relying on stale/packed image reload state. The fix is committed but still requires a workstation rerun; no FBX export or Unreal import is claimed.


## Texture decoder fallback
The workstation's V3 run reached FBX export but Blender 4.0.2 returned an image datablock with no decoded pixels for `m002_head_specular.tga`. The exporter now forces pixel access and, if Blender's decoder still returns no pixels, falls back to a pure-Python TGA decoder for uncompressed/RLE true-colour and grayscale 8/24/32-bit images, respecting TGA origin flags. It builds a Blender image datablock from decoded RGBA pixels and packs it. This source fix is syntax-checked only; it still needs a workstation run and visual texture review.


## Reproducible Blender 4.0.2 CI validation
The root GitHub Actions workflow `.github/workflows/khaled-blender-smoke.yml` downloads the pinned Blender 4.0.2 runtime, runs the TGA decoder unit tests, creates a deterministic FBX fixture, tests RGBA decoding/packing inside Blender, fetches the pinned real Khaled Rocketbox FBX and seven TGA maps, executes the full five-stage candidate pipeline plus eight-view render, then exports a candidate FBX and verifies all seven embedded TGA payloads. The latest green real-source run is 50508570703; its artifact contains the review images, intermediate .blend files, source audit, Export.json and FBX. This proves the pipeline is executable with Blender 4.0.2 and the actual source asset. It does not prove the candidate is aesthetically acceptable, retargeted, imported into Unreal or playable. The current hair/outfit remain provisional and `approved=false`.

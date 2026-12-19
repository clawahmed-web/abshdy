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

Executed locally on synthetic PNG fixtures: 6/6 Python unittest cases passed (complete manifest, missing view, forbidden approval flag, bad dimensions, corrupt CRC and undersized framing). Python syntax compilation passed. No Blender render or Unreal test is claimed by this gate.

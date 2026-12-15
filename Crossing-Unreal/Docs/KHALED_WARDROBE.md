# Khaled provisional wardrobe
Original procedural fantasy open vest and waist sash. OBJ + MTL are committed source geometry, not a render, finished character, or Unreal asset. The teal cloth, brown trim and sash are provisional design defaults; no story/character identity changes. Geometry checked in JavaScript: 718 vertices, 716 quads, 1432 consistently oriented manifold edges, positive enclosed volume and deterministic generation. No Blender fitting or visual acceptance executed.

Run from Crossing-Unreal:
```
node Tools/verify_khaled_wardrobe.cjs --verify
blender --background --python Tools/stage_khaled_wardrobe.py
```
The Blender script imports the original rig, fits the garment using pelvis/neck/shoulder landmarks, stages an approximate three-bone skin blend and flat materials, and saves a separate candidate .blend. It preserves the original FBX and body. Review facing, intersections with the original modern clothes, dimensions, deformation, material UVs and silhouette. No UV texture, final body replacement, final face/hair, cloth simulation, engine import, or approved appearance is claimed. Do not promote without review. Blender API compatibility remains untested.

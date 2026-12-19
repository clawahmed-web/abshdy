"""Non-destructive inventory of the original Rocketbox FBX before wardrobe edits."""
import argparse
import json
import sys
from pathlib import Path

TOKENS = {
    "hair": ("hair", "brow", "beard", "mustache"),
    "clothing": ("shirt", "polo", "cloth", "jacket", "vest", "trouser", "pant", "shoe", "boot", "tie"),
    "body": ("body", "skin", "head", "face", "eye", "teeth", "tongue"),
}


def classify_names(object_name, material_names):
    text = " ".join([object_name, *material_names]).casefold()
    found = [category for category, words in TOKENS.items()
             if any(word in text for word in words)]
    return found or ["unclassified"]


def blender_script_arguments(argv):
    """Extract target-script options from direct or wrapped Blender invocations."""
    if "--" in argv:
        forwarded = argv[argv.index("--") + 1:]
        # The launcher wrapper forwards target_script.py as the first argument.
        if forwarded and forwarded[0].casefold().endswith(".py"):
            forwarded = forwarded[1:]
        return forwarded
    for marker in ("--python", "-P"):
        if marker in argv:
            forwarded = argv[argv.index(marker) + 2:]
            # Blender may pass the target .py path as argv[0] after the runner.
            if forwarded and forwarded[0].casefold().endswith(".py"):
                forwarded = forwarded[1:]
            return forwarded
    forwarded = argv[1:]
    if forwarded and forwarded[0].casefold().endswith(".py"):
        forwarded = forwarded[1:]
    return forwarded


def main():
    import bpy
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args(blender_script_arguments(sys.argv))

    if not args.input.is_file() or args.out.exists():
        raise RuntimeError("Missing FBX input or refusing to overwrite audit output")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(args.input.resolve()),
                             automatic_bone_orientation=False)
    rigs = [obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE"]
    if len(rigs) != 1:
        raise RuntimeError(f"Expected one source armature, found {len(rigs)}")
    rig = rigs[0]
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if not meshes:
        raise RuntimeError("Source FBX contains no meshes")
    rows = []
    for obj in meshes:
        materials = [slot.material.name if slot.material else "" for slot in obj.material_slots]
        world_points = [obj.matrix_world @ __import__("mathutils").Vector(corner)
                        for corner in obj.bound_box]
        bounds = [[min(point[i] for point in world_points),
                   max(point[i] for point in world_points)] for i in range(3)]
        armature_modifiers = [modifier.object.name for modifier in obj.modifiers
                              if modifier.type == "ARMATURE" and modifier.object]
        rows.append({
            "object": obj.name,
            "categories": classify_names(obj.name, materials),
            "vertices": len(obj.data.vertices),
            "polygons": len(obj.data.polygons),
            "materials": materials,
            "vertex_groups": [group.name for group in obj.vertex_groups],
            "armature_modifiers": armature_modifiers,
            "bounds_world": bounds,
            "dimensions": list(obj.dimensions),
            "hide_render": bool(obj.hide_render),
            "hidden": bool(obj.hide_get()),
        })
    result = {
        "status": "source_mesh_inventory_complete",
        "approved": False,
        "blender_version": bpy.app.version_string,
        "source_fbx": str(args.input.resolve()),
        "armature": rig.name,
        "bone_count": len(rig.data.bones),
        "mesh_count": len(rows),
        "meshes": rows,
        "classification_is_heuristic": True,
        "warning": "Inventory only. Do not hide/delete source meshes based on names alone; inspect material and geometry evidence.",
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"Source mesh inventory written: {args.out} ({len(rows)} meshes)")


if __name__ == "__main__":
    main()

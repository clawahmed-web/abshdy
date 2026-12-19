"""Create a tiny, deterministic Blender scene for FBX texture-embedding smoke tests."""
import argparse
import json
import struct
from pathlib import Path
import bpy


def write_tga(path, seed):
    width = height = 8
    header = bytearray(18)
    header[2] = 2
    struct.pack_into("<HH", header, 12, width, height)
    header[16] = 24
    header[17] = 0x20
    pixels = bytearray()
    for y in range(height):
        for x in range(width):
            pixels.extend(((seed + x * 7) % 256, (seed + y * 11) % 256, (seed + x + y) % 256))
    path.write_bytes(header + pixels)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--textures", type=Path, required=True)
    args = parser.parse_args(__import__("sys").argv[__import__("sys").argv.index("--") + 1:])
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.textures.mkdir(parents=True, exist_ok=True)
    names = (
        "m002_body_color.tga", "m002_body_normal.tga", "m002_body_specular.tga",
        "m002_head_color.tga", "m002_head_normal.tga", "m002_head_specular.tga",
        "m002_opacity_color.tga",
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, name in enumerate(names):
        path = args.textures / name
        write_tga(path, 20 + i * 23)
        image = bpy.data.images.load(str(path), check_existing=False)
        material = bpy.data.materials.new(name=f"SmokeMaterial_{i}")
        material.use_nodes = True
        node = material.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        bsdf = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        material.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
        if i == 0:
            first_material = material
    bpy.ops.object.armature_add()
    rig = bpy.context.object
    rig.name = "SmokeArmature"
    for index in range(8):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(index * 1.5, 0, 0))
        mesh = bpy.context.object
        mesh.name = f"SmokeMesh_{index}"
        mesh.parent = rig
        modifier = mesh.modifiers.new("SmokeArmatureModifier", "ARMATURE")
        modifier.object = rig
        mesh.data.materials.append(bpy.data.materials[f"SmokeMaterial_{index % len(names)}"])
    bpy.ops.wm.save_as_mainfile(filepath=str(args.out.resolve()))
    (args.out.parent / "Fixture.json").write_text(json.dumps({
        "status": "fixture_created", "meshes": 8, "textures": list(names),
        "blender_version": bpy.app.version_string
    }, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

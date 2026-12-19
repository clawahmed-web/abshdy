"""Export a reversible Khaled candidate with verified, relinked texture maps."""
import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path

REQUIRED_TEXTURES = (
    "m002_body_color.tga", "m002_body_normal.tga", "m002_body_specular.tga",
    "m002_head_color.tga", "m002_head_normal.tga", "m002_head_specular.tga",
    "m002_opacity_color.tga",
)


def texture_inventory(directory: Path):
    if not directory.is_dir():
        raise RuntimeError(f"Texture directory missing: {directory}")
    result = []
    for name in REQUIRED_TEXTURES:
        path = directory / name
        if not path.is_file() or path.stat().st_size <= 0:
            raise RuntimeError(f"Required texture missing or empty: {name}")
        result.append({"name": name, "bytes": path.stat().st_size,
                       "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    return result


def verify_embedded_texture_payload(payload: bytes, texture_dir: Path, inventory):
    missing = []
    for row in inventory:
        name = row["name"]
        source = (texture_dir / name).read_bytes()
        # The FBX must contain image bytes, not merely the stale external filename.
        if name.encode("ascii") not in payload or source[:256] not in payload:
            missing.append(name)
    if missing:
        raise RuntimeError("FBX is missing embedded texture payloads: " + ", ".join(missing))


def relink_and_pack_images(bpy, texture_dir: Path, export_dir: Path):
    inventory = texture_inventory(texture_dir)
    target_dir = export_dir / "Textures"
    target_dir.mkdir(parents=True, exist_ok=False)
    for row in inventory:
        shutil.copy2(texture_dir / row["name"], target_dir / row["name"])
    expected = {row["name"] for row in inventory}
    matched = set()
    for image in bpy.data.images:
        names = {Path(image.name).name, Path(image.filepath).name}
        name = next((n for n in expected if n in names), None)
        if not name:
            continue
        texture_path = (target_dir / name).resolve()
        # Some source .blend datablocks retain stale/packed image state. Do not
        # trust reload() on that datablock: load a fresh FILE image from the
        # copied, hash-verified texture and remap every user to it.
        fresh = None
        try:
            fresh = bpy.data.images.load(str(texture_path), check_existing=False)
            # Force pixel access: some Blender builds defer decoding until pixels
            # are read, so has_data alone is not a reliable readiness check.
            if min(fresh.size) <= 0 or len(fresh.pixels) == 0:
                raise RuntimeError("Blender image decoder returned no pixels")
        except Exception as decode_error:
            if fresh is not None:
                bpy.data.images.remove(fresh)
            # TGA fallback: decode common true-colour/grayscale and RLE variants
            # without depending on Blender's image decoder.
            import struct
            from array import array
            raw = texture_path.read_bytes()
            if len(raw) < 18:
                raise RuntimeError(f"Invalid TGA header for {name}: {decode_error}")
            id_len, cmap_type, image_type = raw[0], raw[1], raw[2]
            width, height, bpp = struct.unpack_from("<HHB", raw, 12)
            descriptor = raw[17]
            if cmap_type != 0 or image_type not in (2, 3, 10, 11) or bpp not in (8, 24, 32) or width < 1 or height < 1:
                raise RuntimeError(f"Unsupported TGA layout for {name}: type={image_type}, bpp={bpp}, cmap={cmap_type}; Blender decoder: {decode_error}")
            channels = bpp // 8
            pos = 18 + id_len
            total = width * height
            samples = []
            def read_pixel():
                nonlocal_pos = None
                nonlocal_dummy = 0
                nonlocal pos
                if pos + channels > len(raw):
                    raise RuntimeError(f"Truncated TGA pixel data: {name}")
                px = raw[pos:pos + channels]
                pos += channels
                if channels == 1:
                    return (px[0], px[0], px[0], 255)
                return (px[2], px[1], px[0], px[3] if channels == 4 else 255)
            if image_type in (2, 3):
                samples = [read_pixel() for _ in range(total)]
            else:
                while len(samples) < total:
                    if pos >= len(raw):
                        raise RuntimeError(f"Truncated TGA RLE stream: {name}")
                    packet = raw[pos]; pos += 1
                    count = (packet & 0x7f) + 1
                    if len(samples) + count > total:
                        raise RuntimeError(f"Invalid TGA RLE packet: {name}")
                    if packet & 0x80:
                        px = read_pixel()
                        samples.extend([px] * count)
                    else:
                        samples.extend(read_pixel() for _ in range(count))
            # TGA descriptor bit 5 = top origin; bit 4 = right origin.
            top_origin, right_origin = bool(descriptor & 0x20), bool(descriptor & 0x10)
            rgba = array("f", [0.0]) * (total * 4)
            for i, px in enumerate(samples):
                sx, sy = i % width, i // width
                x = width - 1 - sx if right_origin else sx
                y = sy if top_origin else height - 1 - sy
                j = (y * width + x) * 4
                rgba[j:j + 4] = array("f", (v / 255.0 for v in px))
            fresh = bpy.data.images.new(name, width=width, height=height, alpha=True, float_buffer=False)
            fresh.pixels.foreach_set(rgba)
            fresh.update()
            if not fresh.has_data or min(fresh.size) <= 0:
                raise RuntimeError(f"Pure-Python TGA decoder failed for {name}; Blender decoder: {decode_error}")
        fresh.filepath = str(texture_path)
        fresh.filepath_raw = str(texture_path)
        fresh.pack()
        if fresh.packed_file is None:
            raise RuntimeError(f"Texture failed to pack: {name}")
        image.user_remap(fresh)
        if image.users == 0:
            bpy.data.images.remove(image)
        matched.add(name)
    missing = expected - matched
    if missing:
        raise RuntimeError("No Blender image datablock references: " + ", ".join(sorted(missing)))
    bpy.ops.file.pack_all()
    return inventory, target_dir


def main():
    import bpy
    p = argparse.ArgumentParser()
    p.add_argument("--input", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--textures", type=Path, required=True)
    a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
    blend = a.out.with_suffix(".blend")
    if a.out.exists() or blend.exists():
        raise RuntimeError("Refusing overwrite")
    if not a.input.is_file():
        raise RuntimeError("Review blend is missing")
    bpy.ops.wm.open_mainfile(filepath=str(a.input.resolve()))
    rigs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if len(rigs) != 1:
        raise RuntimeError("Expected one armature")
    rig = rigs[0]
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and
              any(m.type == "ARMATURE" and m.object == rig for m in o.modifiers)]
    if len(meshes) < 8:
        raise RuntimeError("Missing source body or candidate pieces")
    inventory, target_dir = relink_and_pack_images(bpy, a.textures, a.out.parent)
    rig.hide_set(False)
    rig.select_set(True)
    for obj in meshes:
        obj.hide_set(False)
        obj.hide_render = False
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    rig.data.pose_position = "REST"
    rig.animation_data_clear()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()))
    result = bpy.ops.export_scene.fbx(
        filepath=str(a.out.resolve()), use_selection=True,
        object_types={"ARMATURE", "MESH"}, add_leaf_bones=False,
        bake_anim=False, path_mode="COPY", embed_textures=True,
    )
    if "FINISHED" not in result or not a.out.is_file() or not a.out.stat().st_size:
        raise RuntimeError("FBX export failed")
    payload = a.out.read_bytes()
    verify_embedded_texture_payload(payload, a.textures, inventory)
    report = {
        "status": "candidate_exported", "approved": False,
        "mesh_count": len(meshes), "bone_count": len(rig.data.bones),
        "textures_supplied": len(inventory), "textures_relinked_and_packed": len(inventory),
        "texture_inventory": inventory, "texture_directory": str(target_dir),
        "material_binding_review_required": True, "original_meshes_preserved": True,
        "fbx_sha256": hashlib.sha256(payload).hexdigest(),
    }
    (a.out.parent / "Export.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("Candidate FBX exported with all seven texture maps relinked, packed and embedded; approval remains false.")


if __name__ == "__main__":
    main()

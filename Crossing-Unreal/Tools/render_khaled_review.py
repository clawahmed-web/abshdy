"""Render a reversible integrated Khaled candidate, not a promoted game asset."""
import argparse
import json
import math
import sys
from pathlib import Path

PARTS = (
    'Khaled_ProvisionalWardrobe', 'Khaled_HairCandidate',
    'Khaled_LeftTrouser', 'Khaled_RightTrouser',
    'Khaled_LeftBoot', 'Khaled_RightBoot', 'Khaled_Accessories',
)
VIEWS = ('Front', 'Left', 'Back', 'Right')


def main():
    import bpy
    from mathutils import Vector
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--input', type=Path, required=True)
    p.add_argument('--out', type=Path, required=True)
    a = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.input.is_file() or a.out.exists():
        raise RuntimeError('Missing integrated blend or existing review directory')
    bpy.ops.wm.open_mainfile(filepath=str(a.input.resolve()))
    scene = bpy.context.scene
    rigs = [o for o in scene.objects if o.type == 'ARMATURE']
    if len(rigs) != 1:
        raise RuntimeError('Expected one original rig')
    rig = rigs[0]
    parts = [bpy.data.objects.get(name) for name in PARTS]
    def bound(o):
        return o is not None and o.type == 'MESH' and any(
            m.type == 'ARMATURE' and m.object == rig for m in o.modifiers)
    if not all(bound(o) for o in parts):
        raise RuntimeError('Integrated candidate parts missing or unbound')
    originals = [o for o in scene.objects if bound(o) and o.name not in PARTS]
    if not originals:
        raise RuntimeError('Reference body missing')
    # Keep every original source mesh. The outfit may overlap existing clothing:
    # review the actual overlap rather than automatically deleting skin or hair.
    rig.animation_data_clear()
    rig.data.pose_position = 'REST'
    bones = rig.data.bones
    def landmark(name):
        return rig.matrix_world @ bones[name].head_local
    pelvis = landmark('Bip01 Pelvis')
    neck = landmark('Bip01 Neck')
    up = (neck - pelvis).normalized()
    le, re = landmark('Bip01 LEye'), landmark('Bip01 REye')
    left = le - re
    left = (left - up * left.dot(up)).normalized()
    forward = up.cross(left).normalized()
    if ((le + re) * .5 - landmark('Bip01 Head')).dot(forward) < 0:
        forward.negate()
    if min(up.length, left.length, forward.length) < .99:
        raise RuntimeError('Invalid review camera basis')
    # Reset source morphs to their base values for a reproducible comparison.
    for obj in originals:
        if obj.data.shape_keys:
            for key in obj.data.shape_keys.key_blocks:
                key.value = 0.0
    for obj in originals + parts:
        obj.hide_set(False)
        obj.hide_render = False
    bpy.context.view_layer.update()
    points = [obj.matrix_world @ Vector(corner)
              for obj in originals + parts for corner in obj.bound_box]
    lo = Vector(tuple(min(p[i] for p in points) for i in range(3)))
    hi = Vector(tuple(max(p[i] for p in points) for i in range(3)))
    center = (lo + hi) * .5
    extent = (hi - lo).length
    if not math.isfinite(extent) or extent < 1e-5:
        raise RuntimeError('Invalid character bounds')
    # Workbench studio lighting uses actual source geometry and material colors,
    # not photorealistic textures or simulated final Unreal lighting.
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'MATERIAL'
    scene.display.shading.show_cavity = True
    scene.display.shading.background_type = 'WORLD'
    scene.render.resolution_x = 900
    scene.render.resolution_y = 1100
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    camera_data = bpy.data.cameras.new('CrossingReviewCamera')
    camera = bpy.data.objects.new('CrossingReviewCamera', camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_data.type = 'ORTHO'
    camera_data.ortho_scale = extent * 1.12
    camera_data.clip_start = extent * .001
    camera_data.clip_end = extent * 12
    a.out.mkdir(parents=True, exist_ok=False)
    rows = []
    for variant in ('Reference', 'Candidate'):
        for obj in parts:
            obj.hide_render = variant == 'Reference'
            obj.hide_set(variant == 'Reference')
        for obj in originals:
            if obj.data.shape_keys:
                for name in ('Crossing_JawCandidate', 'Crossing_CheekCandidate'):
                    key = obj.data.shape_keys.key_blocks.get(name)
                    if key:
                        key.value = .5 if variant == 'Candidate' else 0.
        bpy.context.view_layer.update()
        for view, direction in zip(VIEWS, (forward, left, -forward, -left)):
            camera.location = center + direction * extent * 3
            # Preserve the anatomical up axis instead of relying on world Z.
            from mathutils import Matrix
            right = up.cross(direction).normalized()
            camera.rotation_euler = Matrix((right, up, direction)).transposed().to_euler()
            target = a.out / (variant + '_' + view + '.png')
            scene.render.filepath = str(target.resolve())
            bpy.ops.render.render(write_still=True)
            if not target.is_file() or target.stat().st_size == 0:
                raise RuntimeError('Missing actual render: ' + target.name)
            rows.append({'variant': variant, 'view': view, 'file': target.name})
    # This separate blend is for visual inspection only.
    candidate = a.out / 'Khaled_Review.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(candidate.resolve()))
    if not candidate.is_file() or not candidate.stat().st_size:
        raise RuntimeError('Review blend save failed')
    with (a.out / 'Review.json').open('x', encoding='utf-8') as f:
        json.dump({'status': 'rendered_review_required', 'parts': list(PARTS),
                   'renders': rows, 'blend': candidate.name,
                   'originals_preserved': True, 'approved': False}, f, indent=2)
    print('Review renders ready; inspect fit, clipping and hair before export.')


if __name__ == '__main__':
    main()

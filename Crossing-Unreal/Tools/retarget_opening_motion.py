"""Blender batch retarget of provisional Crossing BVH to Rocketbox rigs."""
import argparse
import math
import re
import sys
from pathlib import Path

# Blender's --python does not guarantee sibling modules are on sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent))

ROLES = dict(Khaled='01', Traveller='03', GuardWest='05', GuardEast='06', King='12', Yamen='15')
STATES = ('Idle', 'Walk', 'Run', 'Jump', 'Fall', 'Land', 'Climb', 'Vault', 'Cast', 'Guard', 'Dodge', 'React')
BONES = dict(zip(
    ('Hips', 'Spine', 'Chest', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand',
     'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot',
     'RightUpLeg', 'RightLeg', 'RightFoot'),
    ('Pelvis', 'Spine', 'Spine2', 'Neck', 'Head', 'L UpperArm', 'L Forearm', 'L Hand',
     'R UpperArm', 'R Forearm', 'R Hand', 'L Thigh', 'L Calf', 'L Foot',
     'R Thigh', 'R Calf', 'R Foot')))
BONES = {k: 'Bip01 ' + v for k, v in BONES.items()}


def parse_bvh(text):
    hierarchy, motion = text.split('\nMOTION\n')
    names = re.findall(r'^\s*(?:ROOT|JOINT) (\w+)\s*$', hierarchy, re.M)
    channels = re.findall(r'^\s*CHANNELS (.+)$', hierarchy, re.M)
    if (names != list(BONES) or channels != ['6 Xposition Yposition Zposition Zrotation Xrotation Yrotation']
            + ['3 Zrotation Xrotation Yrotation'] * (len(BONES)-1)):
        raise ValueError('Unexpected source hierarchy or channel order')
    lines = motion.strip().splitlines()
    count = int(lines[0].removeprefix('Frames: '))
    step = float(lines[1].removeprefix('Frame Time: '))
    if not 2 <= count <= 1000 or not math.isclose(step, 1/24, abs_tol=1e-8) or len(lines) != count+2:
        raise ValueError('Invalid frame count or rate')
    rows = [tuple(map(float, line.split())) for line in lines[2:]]
    for row in rows:
        if len(row) != 54 or not all(math.isfinite(v) and abs(v) <= 180 for v in row) or row[0] != 0 or row[2] != 0:
            raise ValueError('Invalid in-place motion frame')
    return rows


def validate_target(names):
    missing = set(BONES.values()) - set(names)
    if missing:
        raise ValueError('Missing target bones: ' + ', '.join(sorted(missing)))


def retarget(root, out, role):
    import bpy
    from mathutils import Matrix, Vector, Quaternion
    src = root / 'ThirdParty/Rocketbox' / role / 'Export' / ('Male_Adult_' + ROLES[role] + '_facial.fbx')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(src), automatic_bone_orientation=False)
    rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    if len(rigs) != 1:
        raise RuntimeError('Expected one armature: ' + role)
    rig = rigs[0]
    validate_target(rig.data.bones.keys())
    b = rig.data.bones
    pelvis = b[BONES['Hips']].head_local
    up = (b[BONES['Head']].head_local - pelvis).normalized()
    left = b[BONES['LeftUpLeg']].head_local - b[BONES['RightUpLeg']].head_local
    left = (left - up * left.dot(up)).normalized()
    if left.length < .99 or up.length < .99:
        raise RuntimeError('Degenerate body axes')
    forward = left.cross(up).normalized()
    basis = Matrix((left, up, forward)).transposed().to_quaternion()
    height_scale = (b[BONES['Head']].head_local - pelvis).length / 54.0
    scene = bpy.context.scene
    scene.render.fps = 24
    scene.render.fps_base = 1.0
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    dest = out / role
    dest.mkdir(parents=True, exist_ok=False)
    for state in STATES:
        rows = parse_bvh((root/'ArtSource/OpeningMotion'/f'{state}.bvh').read_text(encoding='utf-8'))
        rig.animation_data_clear()
        for pb in rig.pose.bones:
            pb.matrix_basis = Matrix.Identity(4)
            pb.rotation_mode = 'QUATERNION'
        rig.animation_data_create()
        action = bpy.data.actions.new(role+'_'+state)
        rig.animation_data.action = action
        for frame, row in enumerate(rows, 1):
            for index, target in enumerate(BONES.values()):
                pb = rig.pose.bones[target]
                z, x, y = map(math.radians, row[3+3*index:6+3*index])
                q = Quaternion((0,0,1), z) @ Quaternion((1,0,0), x) @ Quaternion((0,1,0), y)
                rest = pb.bone.matrix_local.to_quaternion()
                change = rest.inverted() @ basis
                pb.rotation_quaternion = change @ q @ change.inverted()
                pb.keyframe_insert(data_path='rotation_quaternion', frame=frame, group=target)
                if index == 0:
                    pb.location = rest.inverted() @ (up * row[1] * height_scale)
                    pb.keyframe_insert(data_path='location', frame=frame, group=target)
        scene.frame_start, scene.frame_end = 1, len(rows)
        scene.frame_set(1)
        path = dest/f'{state}.fbx'
        result = bpy.ops.export_scene.fbx(filepath=str(path), use_selection=True, object_types={'ARMATURE'},
            add_leaf_bones=False, bake_anim=True, bake_anim_use_all_actions=False,
            bake_anim_use_nla_strips=False, bake_anim_force_startend_keying=True, bake_anim_simplify_factor=0.0)
        if 'FINISHED' not in result or not path.is_file() or path.stat().st_size == 0:
            raise RuntimeError('Export failed: ' + str(path))
        rig.animation_data.action = None
        bpy.data.actions.remove(action)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    root = Path(__file__).resolve().parents[1]
    p.add_argument('--root', type=Path, default=root)
    p.add_argument('--out', type=Path, default=root/'Saved/OpeningRetargeted')
    p.add_argument('--role', nargs='+', choices=sorted(ROLES), default=list(ROLES))
    p.add_argument('--check-only', action='store_true')
    a = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    if len(set(a.role)) != len(a.role):
        raise ValueError('Duplicate role')
    for state in STATES:
        parse_bvh((a.root/'ArtSource/OpeningMotion'/f'{state}.bvh').read_text(encoding='utf-8'))
    if not a.check_only:
        for role in a.role:
            if (a.out/role).exists():
                raise RuntimeError('Refusing existing output: '+role)
            if not (a.root/'ThirdParty/Rocketbox'/role/'Export'/f'Male_Adult_{ROLES[role]}_facial.fbx').is_file():
                raise RuntimeError('Missing source rig: '+role)
        for role in a.role:
            retarget(a.root, a.out, role)
        if set(a.role) == set(ROLES):
            from opening_retarget_receipt import write_receipt
            write_receipt(a.root, a.out, ROLES, STATES)
    print(f'{len(a.role)*len(STATES)} role-motion pairs; '+('source check only' if a.check_only else 'exported; review required'))


if __name__ == '__main__':
    main()

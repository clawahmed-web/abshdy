"""Create reversible, provisional jaw/cheek shape keys on Khaled's staged rig."""
import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from khaled_face_policy import offsets

KEYS = ('Crossing_JawCandidate', 'Crossing_CheekCandidate')


def stage(rig, obj, left, forward, up, eye, span):
    head = rig.data.bones['Bip01 Head']
    names = {head.name, *(b.name for b in head.children_recursive)}
    groups = {g.index for g in obj.vertex_groups if g.name in names}
    eyes = {g.index for g in obj.vertex_groups if g.name in ('Bip01 LEye', 'Bip01 REye')}
    if not groups:
        return 0
    shape = obj.data.shape_keys
    if shape and (not shape.use_relative or any(shape.key_blocks.get(k) for k in KEYS)):
        raise RuntimeError('Nonrelative keys or existing candidate keys: '+obj.name)
    to_rig = rig.matrix_world.inverted() @ obj.matrix_world
    to_mesh = to_rig.to_3x3().inverted()
    base = shape.reference_key.data if shape else obj.data.vertices
    delta = [[], []]
    changed = 0
    for v, p in zip(obj.data.vertices, base):
        w = min(1., sum(g.weight for g in v.groups if g.group in groups))
        # Keep eyeballs out of the procedural sculpt.
        if sum(g.weight for g in v.groups if g.group in eyes) > .1:
            w = 0.
        local = (to_rig @ p.co - eye)/span
        x,y,z = local.dot(left),local.dot(forward),local.dot(up)
        pair = offsets(x,y,z,w)
        changed += int(any(any(abs(n)>1e-9 for n in d) for d in pair))
        for arr,(dx,dy,dz) in zip(delta,pair):
            arr.append(to_mesh @ ((left*dx+forward*dy+up*dz)*span))
    if changed == 0:
        return 0
    if obj.data.users != 1:
        raise RuntimeError('Refusing shared mesh datablock: '+obj.name)
    if not shape:
        obj.shape_key_add(name='Basis', from_mix=False)
    basis = obj.data.shape_keys.reference_key
    for name, arr in zip(KEYS,delta):
        key = obj.shape_key_add(name=name, from_mix=False)
        key.relative_key = basis
        for i, d in enumerate(arr):
            key.data[i].co = basis.data[i].co + d
        key.slider_min = 0.
        key.slider_max = 1.
        key.value = 0.  # Keep original appearance until candidate is reviewed.
    obj['CrossingFaceReviewRequired'] = True
    return changed


def main():
    import bpy
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=root/'Saved/KhaledWardrobe/Khaled_Wardrobe.blend')
    parser.add_argument('--out', type=Path, default=root/'Saved/KhaledWardrobe/Khaled_FaceCandidate.blend')
    a = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.input.is_file() or a.out.exists() or a.input.resolve() == a.out.resolve():
        raise RuntimeError('Missing source or existing/identical output')
    bpy.ops.wm.open_mainfile(filepath=str(a.input))
    rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    if len(rigs) != 1:
        raise RuntimeError('Expected exactly one Khaled rig')
    rig = rigs[0]
    b = rig.data.bones
    le,re = b['Bip01 LEye'].head_local,b['Bip01 REye'].head_local
    eye = (le+re)*.5
    span = (le-re).length
    up = (b['Bip01 Head'].head_local-b['Bip01 Neck'].head_local).normalized()
    left = le-re
    left = (left-up*left.dot(up)).normalized()
    forward = up.cross(left).normalized()
    if span < 1e-6 or min(up.length,left.length,forward.length)<.99:
        raise RuntimeError('Degenerate face landmarks')
    if (eye-b['Bip01 Head'].head_local).dot(forward)<0:
        forward = -forward
    candidates = [o for o in bpy.context.scene.objects if o.type=='MESH' and
                  any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)]
    total = sum(stage(rig,o,left,forward,up,eye,span) for o in candidates)
    if total < 10:
        raise RuntimeError('Too few facial vertices selected; inspect head landmark mapping')
    a.out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out))
    print(f'{total} candidate facial vertices; two inactive shape keys; visual review required')


if __name__ == '__main__':
    main()

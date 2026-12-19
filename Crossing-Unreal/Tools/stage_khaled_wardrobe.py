"""Stage the original Khaled vest and sash on the source rig in Blender."""
import argparse
import math
import sys
from pathlib import Path


def read_obj(path):
    verts, faces, mats = [], [], []
    material = None
    for line in path.read_text(encoding='utf-8').splitlines():
        parts = line.split()
        if not parts:
            continue
        if parts[0] == 'v':
            p = tuple(map(float, parts[1:]))
            if len(p) != 3 or not all(math.isfinite(v) for v in p):
                raise ValueError('Invalid vertex')
            verts.append(p)
        elif parts[0] == 'usemtl':
            material = parts[1]
        elif parts[0] == 'f':
            face = tuple(int(x)-1 for x in parts[1:])
            if len(face) != 4 or min(face) < 0 or max(face) >= len(verts) or len(set(face)) != 4:
                raise ValueError('Invalid garment quad')
            faces.append(face)
            mats.append(material)
    if not verts or not faces or set(mats) != {'Cloth', 'Trim', 'Leather'}:
        raise ValueError('Incomplete garment')
    return verts, faces, mats


def weights(z):
    # Rest-height blend, not a transfer of the reference skin weights.
    t = max(0., min(1., (z-2.)/27.))
    u = max(0., min(1., (z-25.)/18.))
    return (1.-t, t*(1.-u), t*u)


def main():
    import bpy
    from mathutils import Vector
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=root/'Saved/KhaledWardrobe/Khaled_Wardrobe.blend')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if args.out.exists():
        raise RuntimeError('Refusing existing candidate')
    verts, faces, mats = read_obj(root/'ArtSource/Wardrobe/Khaled_Wardrobe.obj')
    # Close the open front of the vest with a fitted inner-tunic panel. The
    # original source body remains untouched; this panel only fills the visible
    # triangular chest opening in the reversible candidate.
    panel_rows = ((7.0, 14.5, 12.5), (15.0, 15.5, 13.0),
                  (24.0, 16.0, 13.5), (34.0, 17.0, 13.5),
                  (43.0, 16.0, 12.8))
    base = len(verts)
    segments = 16
    for z, radius_x, radius_y in panel_rows:
        for segment in range(segments):
            angle = 2.0*math.pi*segment/segments
            verts.append((radius_x*math.cos(angle),
                          radius_y*math.sin(angle), z))
    for row in range(len(panel_rows)-1):
        lower = base + row*segments
        upper = lower + segments
        for segment in range(segments):
            nxt = (segment+1) % segments
            faces.append((lower+segment, lower+nxt,
                          upper+nxt, upper+segment))
            mats.append('Cloth')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(root/'ThirdParty/Rocketbox/Khaled/Export/Male_Adult_01_facial.fbx'),
                             automatic_bone_orientation=False)
    rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    if len(rigs) != 1:
        raise RuntimeError('Expected exactly one rig')
    rig = rigs[0]
    b = rig.data.bones
    names = ['Bip01 Pelvis', 'Bip01 Spine', 'Bip01 Spine2']
    pelvis = b[names[0]].head_local
    neck = b['Bip01 Neck'].head_local
    height = (neck-pelvis).length
    up = (neck-pelvis).normalized()
    span = b['Bip01 L UpperArm'].head_local-b['Bip01 R UpperArm'].head_local
    span = span-up*span.dot(up)
    if height <= 1e-6 or span.length <= 1e-6:
        raise RuntimeError('Invalid body landmarks')
    left = span.normalized()
    forward = up.cross(left).normalized()
    width = span.length/40.
    scale = height/50.
    fitted = [pelvis + left*x*width + forward*y*width + up*z*scale for x,y,z in verts]
    mesh = bpy.data.meshes.new('Khaled_ProvisionalWardrobe')
    mesh.from_pydata(fitted, [], faces)
    mesh.update()
    if mesh.validate():
        raise RuntimeError('Mesh required corrections')
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = rig
    from mathutils import Matrix
    obj.matrix_parent_inverse = Matrix.Identity(4)
    obj.matrix_basis = Matrix.Identity(4)
    palette = {'Cloth':(.085,.22,.21,1), 'Trim':(.34,.24,.12,1), 'Leather':(.11,.055,.028,1)}
    for name, color in palette.items():
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = color
        mat.use_nodes = True
        mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = color
        mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .78
        mesh.materials.append(mat)
    for poly, name in zip(mesh.polygons, mats):
        poly.material_index = list(palette).index(name)
    groups = [obj.vertex_groups.new(name=n) for n in names]
    for i, (_, _, z) in enumerate(verts):
        for group, weight in zip(groups, weights(z)):
            if weight > 0:
                group.add([i], weight, 'REPLACE')
    modifier = obj.modifiers.new('ReferenceRig', 'ARMATURE')
    modifier.object = rig
    # Keep original body/wardrobe intact; fit and clipping review are mandatory.
    obj['review_required'] = True
    args.out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.out))
    print('Candidate saved; inspect facing, clipping, skinning and silhouette before export')


if __name__ == '__main__':
    main()

"""Stage a separate, hidden short hair candidate on Khaled's existing rig."""
import argparse
import math
import sys
from pathlib import Path


def main():
    import bpy
    from mathutils import Matrix
    root = Path(__file__).resolve().parents[1]
    p = argparse.ArgumentParser()
    p.add_argument('--input', type=Path, default=root/'Saved/KhaledWardrobe/Khaled_FaceCandidate.blend')
    p.add_argument('--out', type=Path, default=root/'Saved/KhaledWardrobe/Khaled_HairCandidate.blend')
    a = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.input.is_file() or a.out.exists() or a.input.resolve()==a.out.resolve():
        raise RuntimeError('Missing input or existing output')
    bpy.ops.wm.open_mainfile(filepath=str(a.input))
    rigs = [o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    if len(rigs)!=1 or bpy.data.objects.get('Khaled_HairCandidate'):
        raise RuntimeError('Expected one rig and no existing hair candidate')
    rig=rigs[0]
    b=rig.data.bones
    le,re=b['Bip01 LEye'].head_local,b['Bip01 REye'].head_local
    eye=(le+re)*.5
    span=(le-re).length
    up=(b['Bip01 Head'].head_local-b['Bip01 Neck'].head_local).normalized()
    left=le-re
    left=(left-up*left.dot(up)).normalized()
    forward=up.cross(left).normalized()
    if span<1e-6 or min(up.length,left.length,forward.length)<.99:
        raise RuntimeError('Degenerate face landmarks')
    if (eye-b['Bip01 Head'].head_local).dot(forward)<0:
        forward=-forward
    verts,faces=[],[]
    for line in (root/'ArtSource/Wardrobe/Khaled_Hair.obj').read_text(encoding='utf-8').splitlines():
        tokens=line.split()
        if not tokens:
            continue
        if tokens[0]=='v':
            x,y,z=map(float,tokens[1:])
            if not all(math.isfinite(n) for n in (x,y,z)):
                raise ValueError('Nonfinite hair vertex')
            verts.append(eye+span*(left*x+forward*y+up*z))
        elif tokens[0]=='f':
            f=tuple(int(i)-1 for i in tokens[1:])
            if len(f) not in (3,4) or len(set(f))!=len(f) or min(f)<0 or max(f)>=len(verts):
                raise ValueError('Invalid face')
            faces.append(f)
    if len(verts)!=514 or len(faces)!=544:
        raise RuntimeError('Unexpected source geometry')
    if Matrix((left,forward,up)).determinant()<0:
        faces=[tuple(reversed(f)) for f in faces]
    mesh=bpy.data.meshes.new('Khaled_HairCandidateMesh')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    if mesh.validate():
        raise RuntimeError('Mesh required corrections')
    obj=bpy.data.objects.new('Khaled_HairCandidate',mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent=rig
    obj.matrix_parent_inverse=Matrix.Identity(4)
    obj.matrix_basis=Matrix.Identity(4)
    group=obj.vertex_groups.new(name='Bip01 Head')
    group.add(list(range(len(verts))),1.0,'REPLACE')
    modifier=obj.modifiers.new('HeadRig','ARMATURE')
    modifier.object=rig
    mat=bpy.data.materials.new('Khaled_HairCandidateMaterial')
    mat.diffuse_color=(.035,.022,.015,1.)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Roughness'].default_value=.64
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth=True
    obj['review_required']=True
    obj.hide_render=True
    obj.hide_set(True)
    a.out.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out))
    print('Hidden hair candidate saved; inspect fit and original hair before enabling')


if __name__=='__main__':
    main()

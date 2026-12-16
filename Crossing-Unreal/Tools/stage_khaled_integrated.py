"""Finish one integrated, non-promoted Khaled wardrobe candidate."""
import argparse
import json
import math
import sys
from pathlib import Path

def main():
    import bpy
    from mathutils import Matrix
    root=Path(__file__).resolve().parents[1]
    p=argparse.ArgumentParser()
    p.add_argument('--input',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--report',type=Path,required=True)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.input.is_file() or a.out.exists() or a.report.exists():
        raise RuntimeError('Missing input or existing output')
    bpy.ops.wm.open_mainfile(filepath=str(a.input))
    rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    if len(rigs)!=1:
        raise RuntimeError('Expected exactly one rig')
    rig=rigs[0]
    b=rig.data.bones
    origin=b['Bip01 Pelvis'].head_local
    neck=b['Bip01 Neck'].head_local
    height=(neck-origin).length
    up=(neck-origin).normalized()
    span=b['Bip01 L UpperArm'].head_local-b['Bip01 R UpperArm'].head_local
    span=span-up*span.dot(up)
    if min(height,span.length)<1e-6:
        raise RuntimeError('Invalid torso landmarks')
    left=span.normalized()
    forward=up.cross(left).normalized() # Match the existing vest staging basis.
    width=span.length/40.
    scale=height/50.
    verts,faces,mats=[],[],[]
    material=None
    for line in (root/'ArtSource/Wardrobe/Khaled_Accessories.obj').read_text().splitlines():
        t=line.split()
        if not t: continue
        if t[0]=='v':
            x,y,z=map(float,t[1:])
            verts.append(origin+left*x*width+forward*y*width+up*z*scale)
        elif t[0]=='usemtl': material=t[1]
        elif t[0]=='f':
            f=tuple(int(i)-1 for i in t[1:])
            if len(f)!=4 or min(f)<0 or max(f)>=len(verts): raise ValueError('Invalid accessory face')
            faces.append(f)
            mats.append(material)
    if len(verts)!=64 or len(faces)!=48:
        raise RuntimeError('Incomplete accessories')
    if Matrix((left,forward,up)).determinant()<0:
        faces=[tuple(reversed(f)) for f in faces]
    mesh=bpy.data.meshes.new('Khaled_Accessories')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    if mesh.validate(): raise RuntimeError('Accessory mesh required correction')
    obj=bpy.data.objects.new(mesh.name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent=rig
    obj.matrix_parent_inverse=Matrix.Identity(4)
    obj.matrix_basis=Matrix.Identity(4)
    for name,color,metal in [('Leather',(.12,.075,.045,1),0.),('Brass',(.38,.24,.08,1),.8)]:
        mat=bpy.data.materials.new('Accessory_'+name)
        mat.diffuse_color=color
        mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=color
        shader.inputs['Metallic'].default_value=metal
        shader.inputs['Roughness'].default_value=.55
        mesh.materials.append(mat)
    for poly,name in zip(mesh.polygons,mats): poly.material_index=['Leather','Brass'].index(name)
    obj.vertex_groups.new(name='Bip01 Pelvis').add(list(range(len(verts))),1.,'REPLACE')
    obj.modifiers.new('PelvisRig','ARMATURE').object=rig
    obj['review_required']=True
    expected=['Khaled_ProvisionalWardrobe','Khaled_HairCandidate','Khaled_LeftTrouser','Khaled_RightTrouser','Khaled_LeftBoot','Khaled_RightBoot','Khaled_Accessories']
    candidates=[]
    for name in expected:
        o=bpy.data.objects.get(name)
        if not o or o.type!='MESH' or not any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers):
            raise RuntimeError('Missing rigged candidate: '+name)
        if not o.data.uv_layers:
            uv=o.data.uv_layers.new(name='CandidateUV')
            # Per-face planar projection in object coordinates, intentionally provisional.
            for poly in o.data.polygons:
                axis=max(range(3),key=lambda i:abs(poly.normal[i]))
                axes=[i for i in range(3) if i!=axis]
                for li in poly.loop_indices:
                    co=o.data.vertices[o.data.loops[li].vertex_index].co
                    uv.data[li].uv=(co[axes[0]]/height,co[axes[1]]/height)
        for mat in o.data.materials:
            if not mat: raise RuntimeError('Missing material')
            mat.use_nodes=True
            shader=mat.node_tree.nodes.get('Principled BSDF')
            shader.inputs['Base Color'].default_value=mat.diffuse_color
            if 'Brass' not in mat.name:
                shader.inputs['Roughness'].default_value=.78 if 'Hair' not in mat.name else .64
                # Non-destructive procedural micro-surface, no baked textures yet.
                nodes=mat.node_tree.nodes
                if not nodes.get('CrossingCandidateNoise'):
                    noise=nodes.new('ShaderNodeTexNoise')
                    noise.name='CrossingCandidateNoise'
                    noise.inputs['Scale'].default_value=65.
                    bump=nodes.new('ShaderNodeBump')
                    bump.inputs['Strength'].default_value=.12
                    bump.inputs['Distance'].default_value=.015
                    mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
                    mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
        for v in o.data.vertices:
            w=sum(g.weight for g in v.groups)
            if not math.isfinite(w) or abs(w-1.)>.0001: raise RuntimeError('Invalid skin weights: '+name)
        o.hide_render=True
        o.hide_set(True)
        candidates.append({'name':name,'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'uv':True,'review_required':True})
    keys=set()
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and o.data.shape_keys:
            keys.update(k.name for k in o.data.shape_keys.key_blocks)
    if not {'Crossing_JawCandidate','Crossing_CheekCandidate'}<=keys:
        raise RuntimeError('Missing reversible face morphs')
    a.out.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out))
    if not a.out.is_file() or not a.out.stat().st_size: raise RuntimeError('Save failed')
    with a.report.open('x',encoding='utf-8') as f:
        json.dump({'status':'staged_not_accepted','candidates':candidates,'face_keys':sorted(keys),'review_required':True},f,indent=2)
    print('Integrated Khaled candidate staged; review original clothes, body, hair and deformation before promotion')


if __name__=='__main__':
    main()

"""Fit separately staged lower wardrobe shells; never replace original clothes."""
import argparse
import math
import sys
from pathlib import Path


def read_parts(path):
    verts, parts = [], {}
    name, material = None, None
    for line in path.read_text(encoding='utf-8').splitlines():
        t=line.split()
        if not t:
            continue
        if t[0]=='v':
            v=tuple(map(float,t[1:]))
            if len(v)!=3 or not all(math.isfinite(x) for x in v):
                raise ValueError('Invalid vertex')
            verts.append(v)
        elif t[0]=='o':
            name=t[1]
            if name in parts:
                raise ValueError('Duplicate part')
            parts[name]=[]
        elif t[0]=='usemtl':
            material=t[1]
        elif t[0]=='f':
            f=tuple(int(i)-1 for i in t[1:])
            if len(f)!=4 or len(set(f))!=4 or min(f)<0 or max(f)>=len(verts):
                raise ValueError('Invalid quad')
            parts[name].append((f,material))
    if set(parts)!={'LeftTrouser','RightTrouser','LeftBoot','RightBoot'}:
        raise ValueError('Invalid parts')
    return verts,parts


def main():
    import bpy
    from mathutils import Matrix
    root=Path(__file__).resolve().parents[1]
    p=argparse.ArgumentParser()
    p.add_argument('--input',type=Path,default=root/'Saved/KhaledWardrobe/Khaled_HairCandidate.blend')
    p.add_argument('--out',type=Path,default=root/'Saved/KhaledWardrobe/Khaled_LowerCandidate.blend')
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.input.is_file() or a.out.exists() or a.input.resolve()==a.out.resolve():
        raise RuntimeError('Missing source or existing output')
    verts,parts=read_parts(root/'ArtSource/Wardrobe/Khaled_Lower.obj')
    bpy.ops.wm.open_mainfile(filepath=str(a.input))
    rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    if len(rigs)!=1:
        raise RuntimeError('Expected one rig')
    rig=rigs[0]
    b=rig.data.bones
    left=(b['Bip01 L Thigh'].head_local-b['Bip01 R Thigh'].head_local).normalized()
    palette={'Linen':(.18,.16,.12,1),'Stitch':(.35,.27,.16,1),'Leather':(.12,.075,.045,1),'Sole':(.045,.035,.03,1)}
    for name,rows in parts.items():
        side='L' if name.startswith('Left') else 'R'
        sign=1 if side=='L' else -1
        thigh,calf,foot=[b['Bip01 '+side+' '+n] for n in ('Thigh','Calf','Foot')]
        origin=thigh.head_local
        length=(foot.head_local-origin).length
        up=(origin-foot.head_local).normalized()
        lateral=(left-up*left.dot(up)).normalized()
        forward=up.cross(lateral).normalized()
        toe=b['Bip01 '+side+' Toe0'].head_local
        if (toe-foot.head_local).dot(forward)<0:
            forward=-forward
        if length<1e-6 or min(up.length,lateral.length,forward.length)<.99:
            raise RuntimeError('Invalid leg landmarks')
        ids=sorted({i for face,_ in rows for i in face})
        index={v:i for i,v in enumerate(ids)}
        points=[origin+length*(lateral*(verts[i][0]-.22*sign)+forward*verts[i][1]+up*verts[i][2]) for i in ids]
        faces=[tuple(index[i] for i in f) for f,_ in rows]
        if Matrix((lateral,forward,up)).determinant()<0:
            faces=[tuple(reversed(f)) for f in faces]
        mesh=bpy.data.meshes.new('Khaled_'+name)
        mesh.from_pydata(points,[],faces)
        mesh.update()
        if mesh.validate():
            raise RuntimeError('Mesh required correction')
        obj=bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent=rig
        obj.matrix_parent_inverse=Matrix.Identity(4)
        obj.matrix_basis=Matrix.Identity(4)
        for matname,color in palette.items():
            mat=bpy.data.materials.new('Lower_'+matname)
            mat.diffuse_color=color
            mesh.materials.append(mat)
        for poly,(_,matname) in zip(mesh.polygons,rows):
            poly.material_index=list(palette).index(matname)
            poly.use_smooth=True
        groups=[obj.vertex_groups.new(name=x.name) for x in (thigh,calf,foot)]
        knee=(origin-calf.head_local).dot(up)/length
        for j,i in enumerate(ids):
            depth=-verts[i][2]
            # Provisional blend around knee and ankle, no weight transfer.
            t=max(0.,min(1.,(depth-knee+.10)/.20))
            u=max(0.,min(1.,(depth-.86)/.18)) if name.endswith('Boot') else 0.
            weights=((1-t)*(1-u),t*(1-u),u)
            for group,w in zip(groups,weights):
                if w>0:
                    group.add([j],w,'REPLACE')
        mod=obj.modifiers.new('LegRig','ARMATURE')
        mod.object=rig
        obj['review_required']=True
        obj.hide_render=True
        obj.hide_set(True)
    a.out.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out))
    print('Four hidden lower wardrobe candidates saved; inspect fit and walking deformation')


if __name__=='__main__':
    main()

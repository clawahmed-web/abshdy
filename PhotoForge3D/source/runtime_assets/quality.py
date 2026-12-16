"""Hunyuan3D cloud connector and local mesh import. No silent reconstruction fallback."""
import argparse, os, sys, shutil, base64, io, struct, json
from pathlib import Path

def say(s): print('PHOTOFORGE: '+str(s), flush=True)

def compatible_glb(path):
    """Decode embedded WebP atlases to PNG for older trimesh versions.
    Keep the downloaded GLB untouched. Only the import buffer is changed.
    """
    from PIL import Image
    data = Path(path).read_bytes()
    if len(data) < 20 or len(data) > 512 * 1024 * 1024:
        raise ValueError('Invalid or oversized GLB')
    magic, version, length = struct.unpack_from('<III', data)
    if magic != 0x46546c67 or version != 2 or length != len(data):
        raise ValueError('Invalid GLB header')
    chunks = []; pos = 12
    while pos + 8 <= len(data):
        size, kind = struct.unpack_from('<II', data, pos); pos += 8
        if pos + size > len(data): raise ValueError('Truncated GLB chunk')
        chunks.append((kind, data[pos:pos+size])); pos += size
    if pos != len(data) or not chunks or chunks[0][0] != 0x4e4f534a:
        raise ValueError('Invalid GLB chunks')
    doc = json.loads(chunks[0][1])
    ext = 'EXT_texture_webp'
    if not any(ext in t.get('extensions', {}) for t in doc.get('textures', [])):
        return io.BytesIO(data)
    if len(chunks)!=2 or chunks[1][0]!=0x004e4942 or len(doc.get('buffers',[]))!=1:
        raise ValueError('WebP import requires embedded GLB textures')
    blob = bytearray(chunks[1][1]); converted={}
    for t in doc['textures']:
        if ext not in t.get('extensions', {}): continue
        src = t['extensions'][ext]['source']
        if src not in converted:
            im = doc['images'][src]; view=doc['bufferViews'][im['bufferView']]
            start=view.get('byteOffset',0); end=start+view['byteLength']
            if view.get('buffer') != 0 or start<0 or end>len(blob): raise ValueError('Invalid embedded WebP view')
            with Image.open(io.BytesIO(blob[start:end])) as decoded:
                if decoded.width>8192 or decoded.height>8192: raise ValueError('Texture too large')
                output=io.BytesIO(); decoded.convert('RGBA').save(output,format='PNG')
            png=output.getvalue(); blob.extend(b'\0'*(-len(blob)%4)); offset=len(blob); blob.extend(png)
            newview=len(doc['bufferViews']); doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(png)})
            converted[src]=len(doc['images']);doc['images'].append({'bufferView':newview,'mimeType':'image/png'})
        t['source']=converted[src];del t['extensions'][ext]
        if not t['extensions']: del t['extensions']
    for key in ('extensionsUsed','extensionsRequired'):
        if key in doc: doc[key]=[x for x in doc[key] if x!=ext]
    blob.extend(b'\0'*(-len(blob)%4));doc['buffers'][0]['byteLength']=len(blob)
    header=json.dumps(doc,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
    return io.BytesIO(struct.pack('<III',0x46546c67,2,28+len(header)+len(blob))+struct.pack('<II',len(header),0x4e4f534a)+header+struct.pack('<II',len(blob),0x004e4942)+blob)


def import_mesh(path, output, preserve_coordinates=False):
    import numpy as np
    import trimesh
    from mesh_bridge import native_mesh
    import json
    scene=trimesh.load(compatible_glb(path),file_type='glb',force='scene',process=False) if Path(path).suffix.lower()=='.glb' else trimesh.load(str(path), force='scene', process=False)
    vs=[]; fs=[]; cs=[]; uvs=[]; textures=[]; offset=0
    for node in scene.graph.nodes_geometry:
        matrix, name=scene.graph[node]
        m=scene.geometry[name].copy()
        if not isinstance(m,trimesh.Trimesh) or not len(m.faces): continue
        m.apply_transform(matrix)
        v=np.asarray(m.vertices).copy(); f=np.asarray(m.faces).copy()
        if Path(path).suffix.lower()=='.glb':
            # glTF Y-up, front +Z -> editor Z-up, front -Y.
            v=v[:,[0,2,1]]; v[:,1]*=-1
        visual=m.visual
        ti=-1; faceuv=np.zeros((len(f),3,2))
        if visual.kind=='texture':
            uv=np.asarray(visual.uv)
            # sample texture at each triangle's UV centroid, rather than smearing an entire image.
            from trimesh.visual.color import uv_to_color
            mat=visual.material
            im=getattr(mat,'baseColorTexture',None)
            if im is None: im=getattr(mat,'image',None)
            if im is not None:
                fc=uv_to_color(uv[f].mean(axis=1),im)[:,:3]
                im=im.convert('RGB'); im.thumbnail((4096,4096)); b=io.BytesIO(); im.save(b,format='PNG'); ti=len(textures); textures.append(base64.b64encode(b.getvalue()).decode('ascii')); faceuv=uv[f]
            else:
                fc=np.tile(np.asarray(mat.main_color)[:3],(len(f),1))
        elif visual.kind in ('face','vertex'):
            fc=np.asarray(visual.face_colors)[:,:3]
        else: fc=np.tile([185,190,203],(len(f),1))
        good=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,2]!=f[:,0]); f=f[good]; fc=fc[good]; faceuv=faceuv[good]
        uvs.extend(dict(Texture=ti,Points=[dict(U=float(u),V=float(v)) for u,v in row]) for row in faceuv)
        vs.append(v); fs.append(f+offset); cs.append(fc); offset+=len(v)
    if not vs: raise ValueError('No triangular geometry in file')
    v=np.concatenate(vs); f=np.concatenate(fs); colors=np.concatenate(cs)
    if len(v)>2000000 or len(f)>4000000: raise ValueError('Mesh too large; export a simplified mesh first')
    data=native_mesh(v,f,np.full((len(v),3),190,dtype=np.uint8))
    if preserve_coordinates:
        for point,xyz in zip(data['V'],v):
            point.update(zip(('X','Y','Z'),map(float,xyz)))
    if textures: data['UV']=uvs; data['Textures']=textures
    for face,c in zip(data['F'], colors): face['Color']=dict(zip(('R','G','B'),map(int,c)))
    p=Path(output); t=p.with_suffix('.tmp'); t.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8'); t.replace(p)


def endpoint_call(client, api, name, values):
    info = api.get('named_endpoints', {}).get(name)
    if not info:
        raise RuntimeError('Required AI endpoint unavailable: ' + name)
    args = []
    for param in info.get('parameters', []):
        key = param['parameter_name']
        if key in values:
            args.append(values[key])
        elif param.get('parameter_has_default'):
            args.append(param.get('parameter_default'))
        else:
            raise RuntimeError('AI service API changed: ' + key)
    return client.predict(*args, api_name=name)


def downloaded_file(value):
    if isinstance(value, (tuple, list)) and len(value) == 1:
        value = value[0]
    if isinstance(value, dict):
        value = value.get('path') or value.get('value')
    if not isinstance(value, str) or not Path(value).is_file():
        raise RuntimeError('AI service did not return a downloadable file')
    return Path(value)


def fetch_trellis(image, dest, resolution):
    from gradio_client import Client, handle_file
    say('Connecting to Microsoft TRELLIS.2; selected photo is uploaded')
    client = Client('microsoft/TRELLIS.2', verbose=False)
    api = client.view_api(return_format='dict', print_info=False)
    say('AI foreground preparation')
    prepared = downloaded_file(endpoint_call(client, api, '/preprocess_image', {'input':handle_file(image), 'image':handle_file(image)}))
    say('Generating 3D shape and neural materials from all directions')
    values = {'image':handle_file(str(prepared)), 'seed':1234,
              'resolution':'512' if resolution <= 256 else '1024',
              'decimation_target':100000, 'texture_size':2048}
    result = endpoint_call(client, api, '/generate_glb', values)
    src = downloaded_file(result)
    if src.suffix.lower() != '.glb':
        raise RuntimeError('Expected a textured GLB from TRELLIS.2')
    dest = Path(dest).with_suffix('.glb')
    shutil.copy2(src, dest)
    return dest


def fetch_cloud(image, mode, dest, resolution):
    if mode == 'trellis': return fetch_trellis(image, dest, resolution)
    from gradio_client import Client, handle_file
    say('Connecting to public Hunyuan3D demo (uploads selected image)')
    client=Client('tencent/Hunyuan3D-2.1' if mode=='color' else 'tencent/Hunyuan3D-2', verbose=False)
    api=client.view_api(return_format='dict',print_info=False)
    name='/shape_generation' if mode=='shape' else '/generation_all'
    info=api.get('named_endpoints',{}).get(name)
    if not info: raise RuntimeError('Requested API unavailable. Use Open Hunyuan demo, export GLB, then Import mesh.')
    values={'caption':None,'image':handle_file(image),'mv_image_front':None,'mv_image_back':None,'mv_image_left':None,'mv_image_right':None,'steps':30,'guidance_scale':5.5,'seed':1234,'octree_resolution':resolution,'check_box_rembg':True,'num_chunks':8000,'randomize_seed':False}
    args=[]
    for param in info.get('parameters',[]):
        key=param['parameter_name']
        if key not in values:
            if param.get('parameter_has_default'): args.append(param.get('parameter_default')); continue
            raise RuntimeError('Demo API changed: '+key)
        args.append(values[key])
    say('Generating '+mode+' on remote GPU; public demo quota and queue apply')
    result=client.predict(*args,api_name=name)
    result=result if isinstance(result,(tuple,list)) else [result]
    idx=0 if mode=='shape' else 1
    if len(result)<=idx: raise RuntimeError('No model returned')
    item=result[idx]
    if isinstance(item,dict): item=item.get('path') or item.get('value')
    if not isinstance(item,str) or not Path(item).is_file(): raise RuntimeError('No downloadable mesh returned. Try browser export.')
    p=Path(item); dest=Path(dest).with_suffix(p.suffix.lower())
    if dest.suffix not in ('.glb','.obj','.stl','.ply'): raise RuntimeError('Unexpected mesh file type '+dest.suffix)
    shutil.copy2(p,dest)
    return dest

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--mode',choices=['import','shape','color','trellis'],required=True); p.add_argument('--input',required=True); p.add_argument('--output',required=True); p.add_argument('--asset'); p.add_argument('--resolution',type=int,default=256); p.add_argument('--preserve-coordinates',action='store_true'); a=p.parse_args()
    try:
        src=Path(a.input)
        if a.mode!='import': src=fetch_cloud(str(src),a.mode,a.asset,a.resolution)
        say('Importing editable geometry: '+src.name)
        import_mesh(src,a.output,a.preserve_coordinates)
        say('Mesh ready; original GLB retains full textures if supplied')
    except Exception as e:
        import traceback; traceback.print_exc(); say('ERROR: '+str(e)); sys.exit(1)

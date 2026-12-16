"""Actual TripoSR neural inference, not a silhouette extrusion fallback."""
import argparse, os, sys, traceback
from pathlib import Path
ROOT = Path(__file__).resolve().parent
os.environ.setdefault('HF_HOME', str(ROOT/'cache'/'hf'))
os.environ.setdefault('U2NET_HOME', str(ROOT/'cache'/'rembg'))
sys.path.insert(0, str(ROOT/'TripoSR'))
sys.path.insert(0, str(ROOT))

def report(msg): print('PHOTOFORGE: '+msg, flush=True)

def main():
    p=argparse.ArgumentParser(); p.add_argument('--image',required=True); p.add_argument('--output',required=True); p.add_argument('--resolution',type=int,choices=[96,128,160],default=96); p.add_argument('--device',choices=['auto','cpu','cuda'],default='auto'); args=p.parse_args()
    report('Loading AI runtime')
    import numpy as np
    import torch, rembg
    from PIL import Image, ImageOps
    from tsr.system import TSR
    from tsr.utils import resize_foreground
    from mesh_bridge import write_native
    device='cpu'
    if args.device=='cuda':
        if not torch.cuda.is_available(): raise RuntimeError('CUDA unavailable; use auto or CPU')
        device='cuda:0'
    elif args.device=='auto' and torch.cuda.is_available() and torch.cuda.mem_get_info()[0]>=6*1024**3:
        device='cuda:0'
    report('Removing background')
    im=ImageOps.exif_transpose(Image.open(args.image)).convert('RGBA')
    im.thumbnail((1536,1536))
    if im.getchannel('A').getextrema()[0] == 255:
        im=rembg.remove(im,session=rembg.new_session('u2net',providers=['CPUExecutionProvider'])).convert('RGBA')
    if im.getchannel('A').getbbox() is None: raise ValueError('No foreground detected; try a clearer picture')
    im=resize_foreground(im,0.85)
    arr=np.asarray(im,dtype=np.float32)/255
    im=Image.fromarray(np.rint((arr[:,:,:3]*arr[:,:,3:4]+0.5*(1-arr[:,:,3:4]))*255).astype(np.uint8))
    im.save(Path(args.output).with_name('prepared.png'))
    report('Loading TripoSR model on '+device)
    model=TSR.from_pretrained('stabilityai/TripoSR',config_name='config.yaml',weight_name='model.ckpt').eval()
    model.renderer.set_chunk_size(1024)
    def infer(d):
        model.to(d)
        with torch.inference_mode():
            report('Neural 3D inference on '+d)
            code=model([im],device=d)
            report('Extracting neural geometry and colors')
            return model.extract_mesh(code,True,resolution=args.resolution)[0]
    try: mesh=infer(device)
    except torch.cuda.OutOfMemoryError:
        if device=='cpu': raise
        report('GPU memory exhausted; retrying on CPU')
        model.to('cpu'); torch.cuda.empty_cache()
        mesh=infer('cpu')
    mesh.fix_normals()
    write_native(args.output,mesh)
    report('AI mesh ready')

if __name__=='__main__':
    try: main()
    except Exception as e:
        report('ERROR: '+str(e)); traceback.print_exc(); sys.exit(1)

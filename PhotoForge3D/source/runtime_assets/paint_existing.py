"""Optional Hunyuan3D-2.1 Paint worker; run in an already configured GPU environment."""
import argparse, os, sys
from pathlib import Path

def paint(repo, mesh, image, output):
    repo, mesh, image, output = map(lambda p: Path(p).resolve(), (repo, mesh, image, output))
    if not (repo/'hy3dpaint'/'textureGenPipeline.py').is_file():
        raise ValueError('Select Hunyuan3D-2.1 hy3dpaint/textureGenPipeline.py')
    os.chdir(repo)
    sys.path.insert(0, str(repo))
    sys.path.insert(0, str(repo/'hy3dpaint'))
    from textureGenPipeline import Hunyuan3DPaintPipeline, Hunyuan3DPaintConfig
    config = Hunyuan3DPaintConfig(max_num_view=6, resolution=512)
    pipe = Hunyuan3DPaintPipeline(config)
    pipe(mesh_path=str(mesh), image_path=str(image), output_mesh_path=str(output), use_remesh=False, save_glb=False)
    if not output.is_file():
        raise RuntimeError('Paint pipeline did not write textured OBJ')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('repo','mesh','image','output'): p.add_argument('--'+name, required=True)
    a=p.parse_args(); paint(a.repo,a.mesh,a.image,a.output)

"""Download upstream implementation and cache model files for local use."""
from pathlib import Path
import os, shutil, urllib.request, zipfile, tempfile
ROOT=Path(__file__).resolve().parent
os.environ.setdefault('HF_HOME',str(ROOT/'cache'/'hf'))
os.environ.setdefault('U2NET_HOME',str(ROOT/'cache'/'rembg'))
from huggingface_hub import hf_hub_download
import rembg
if not (ROOT/'TripoSR'/'tsr'/'system.py').exists():
    with tempfile.TemporaryDirectory() as td:
        z=Path(td)/'source.zip'
        urllib.request.urlretrieve('https://github.com/VAST-AI-Research/TripoSR/archive/refs/heads/main.zip',z)
        with zipfile.ZipFile(z) as f:
            dest=Path(td)/'src'; f.extractall(dest)
        source=next(dest.iterdir()); shutil.copytree(source,ROOT/'TripoSR',dirs_exist_ok=True)
print('Caching model weights (large download)...',flush=True)
for repo, files in [('stabilityai/TripoSR',['config.yaml','model.ckpt']),('facebook/dino-vitb16',['config.json'])]:
    for file in files: hf_hub_download(repo_id=repo,filename=file)
print('Caching background removal model...',flush=True)
rembg.new_session('u2net',providers=['CPUExecutionProvider'])
print('AI assets downloaded. Checking imports...',flush=True)
import sys
sys.path.insert(0,str(ROOT/'TripoSR')); sys.path.insert(0,str(ROOT))
from tsr.system import TSR
print('Setup completed. Launch PhotoForge3D.exe.',flush=True)

"""Convert neural model output to the native PhotoForge mesh format."""
import json
from pathlib import Path
import numpy as np

def native_mesh(vertices, faces, colors):
    v = np.asarray(vertices, dtype=np.float64)
    f = np.asarray(faces, dtype=np.int64)
    c = np.asarray(colors)
    if v.ndim != 2 or v.shape[1] != 3 or len(v) < 4 or len(v) > 2000000 or not np.isfinite(v).all():
        raise ValueError('Invalid or oversized AI vertices')
    if f.ndim != 2 or f.shape[1] != 3 or len(f) < 4 or len(f) > 4000000 or f.min() < 0 or f.max() >= len(v):
        raise ValueError('Invalid or oversized AI faces')
    if c.ndim != 2 or c.shape[0] != len(v) or c.shape[1] < 3 or not np.isfinite(c).all():
        raise ValueError('Missing vertex colors')
    # TripoSR uses z-up. Fit the result into PhotoForge's -1..1 viewport.
    lo, hi = v.min(axis=0), v.max(axis=0)
    extent = (hi-lo).max()
    if extent <= 1e-8: raise ValueError('Degenerate AI mesh')
    v = (v - (hi+lo)/2) * (1.8/extent)
    c = np.clip(c[:, :3],0,255)
    fc = np.rint(c[f].mean(axis=1)).astype(np.uint8)
    return {'V':[dict(X=float(x),Y=float(y),Z=float(z)) for x,y,z in v], 'F':[dict(A=int(a), B=int(b), C=int(d), Color=dict(R=int(r),G=int(g),B=int(bl))) for (a,b,d),(r,g,bl) in zip(f,fc)]}

def write_native(path, mesh):
    data = native_mesh(mesh.vertices, mesh.faces, mesh.visual.vertex_colors)
    p = Path(path); tmp = p.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, separators=(',',':')), encoding='utf-8')
    tmp.replace(p)

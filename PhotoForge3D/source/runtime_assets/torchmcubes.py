"""CPU isosurface adapter for TripoSR; avoids compiling a CUDA extension."""
import numpy as np
import torch
from skimage.measure import marching_cubes as sk_marching_cubes

def marching_cubes(volume, level):
    v, f, _, _ = sk_marching_cubes(volume.detach().float().cpu().numpy(), level=float(level), gradient_direction='ascent', allow_degenerate=False)
    # TSR's helper reverses the extension's z,y,x output back into x,y,z.
    return torch.from_numpy(np.ascontiguousarray(v[:, ::-1])), torch.from_numpy(np.ascontiguousarray(f, dtype=np.int64))

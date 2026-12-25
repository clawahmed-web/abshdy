"""TripoSR's marching-cubes interface, backed by a prebuilt CPU wheel."""
import numpy as np
import torch
from skimage.measure import marching_cubes as _extract_surface

ABSHDY_CPU_SURFACE = True


def marching_cubes(volume: torch.Tensor, threshold: float) -> tuple[torch.Tensor, torch.Tensor]:
    grid = volume.detach().to(device="cpu", dtype=torch.float32).contiguous().numpy()
    vertices, faces, _, _ = _extract_surface(
        grid,
        level=threshold,
        gradient_direction="ascent",
        allow_degenerate=False,
    )
    # TripoSR's helper expects x/y/z from torchmcubes, then reverses them into the grid's order.
    xyz = np.ascontiguousarray(vertices[:, ::-1], dtype=np.float32)
    triangles = np.ascontiguousarray(faces, dtype=np.int64)
    return torch.from_numpy(xyz).to(volume.device), torch.from_numpy(triangles).to(volume.device)

# Original PATCH-062 — verified NVIDIA VRAM reporting

## Implemented

- Moved `nvidia-smi` output parsing into a testable helper. Successful CSV output is interpreted as MiB and converted to GiB; when multiple NVIDIA adapters are present, the reported total is the largest individual adapter rather than their sum.
- Missing, failed, empty, zero, or malformed probes return unknown (`null`) and an explicit `vramSource` instead of reporting a false zero. Arabic UI text labels the VRAM value.
- Existing TripoSR readiness continues to use its local PyTorch-reported GPU memory for the 6 GB reference warning; the host status value is total adapter memory and remains advisory.

## Verification

- Hardware parsing tests passed 7/7, including 4 GB conversion, multiple adapters, and missing/failed probes. Combined with the 3D editor/print tests, the focused suite passed 44/44.
- `node --check server.mjs`, `node --check web/app.js`, and `node --check lib/hardware-info.mjs` passed.
- CI and preview are pending. No local `nvidia-smi` probe, target RTX 3060 measurement, or TripoSR inference was run.

## Next

- Original PATCH-063 is next: make the low-end/balanced/high-memory profiles and recommendations explain their limits for local 3D and model use.

`main` remains unchanged. Original V120 numbering is unchanged.

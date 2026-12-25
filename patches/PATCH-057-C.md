# Inserted PATCH-057-C — local TripoSR setup and low-memory inference

## Implemented

- Added `scripts/setup-triposr.ps1`. It asks before downloading the official TripoSR source and pretrained weights to `%LOCALAPPDATA%\Abshdy`, creates an isolated Python virtual environment, installs upstream requirements, verifies the files, and can persist the three local paths in the current Windows user environment. GPU-enabled PyTorch must be installed first using the official [PyTorch selector](https://pytorch.org/get-started/locally/). The setup helper never writes model weights to the repository.
- Extended `/api/mesh/status` to check Python, Pillow and PyTorch imports, run `run.py --help` to verify the upstream CLI imports, and report CUDA availability and VRAM. It returns only safe dependency labels and version/capability fields; configured paths and Python diagnostics are not returned. The import check runs offline and does not load the checkpoint or perform inference.
- Added a below-6-GB VRAM notice and staged CUDA out-of-memory retries at chunk sizes 256, 128, 64 and 32 before CPU fallback. The upstream TripoSR README says its default needs about 6 GB and smaller chunks reduce VRAM use. A 4 GB GPU may still fail or require a slow CPU run.

## Verification

- Focused 3D/TripoSR checks passed 49/49 across safe readiness labels, a mocked Python/CLI probe, retry/fallback behavior, geometry editing, splitting, colors, OBJ/MTL export, and bilingual UI wiring.
- `node --check` passed for `lib/local-triposr.mjs`, `server.mjs`, `web/app.js`, and the three changed JavaScript test files. PowerShell parsed the setup script successfully without executing it.
- The local `/api/mesh/status` integration test could not connect to loopback because this Windows environment returned `EACCES`. GitHub Actions [47598242709](https://github.com/clawahmed-web/abshdy/actions/runs/47598242709) and OCR [47598242711](https://github.com/clawahmed-web/abshdy/actions/runs/47598242711) passed.
- No official weights were downloaded in this session. No real image-to-mesh inference, Lenovo run, slicer import, or physical print was performed.

## Limits and next work

- The setup script still requires the owner to install a GPU-compatible PyTorch build and explicitly confirm the official source/weight downloads. The readiness test verifies imports and files, not checkpoint validity or generated shape quality.
- Image-to-mesh inference remains unverified on the owner's Lenovo Legion RTX 3060 4 GB and HONOR 400 Pro. Semantic mesh separation, arbitrary Boolean add/cut, per-surface painting, texture editing, hole repair, project persistence, and slicer/print validation remain open.
- Original PATCH-058 resumes with local project save/load. Keep the full generated mesh editable, test one real input image on the target PC, then continue Boolean operations and more flexible printable-part splitting; the 120-item numbering remains unchanged.

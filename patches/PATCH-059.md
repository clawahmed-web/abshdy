# Original PATCH-059 — reliable local TripoSR setup on Windows

## Implemented

- The opt-in installer prefers Python 3.11, then 3.10, through the Windows Python launcher. If neither is installed, it uses the existing `python` command and warns when its version is outside 3.10/3.11.
- After the owner installs a GPU-enabled PyTorch build in the setup-created virtual environment, the installer adds `scikit-build-core`, `pybind11`, CMake, and Ninja, then builds the upstream `torchmcubes` extension with `--no-build-isolation`. This follows the extension project's installation guidance so compilation sees the same PyTorch installation.
- A failed Windows extension build now points to Visual Studio C++ Build Tools and the Windows SDK. If CUDA Toolkit 12+ is absent, setup warns that PyTorch inference may still use CUDA while mesh surface extraction falls back to the CPU.
- Bilingual setup guidance explains these requirements before the user starts the install. Model/source downloads remain confirmation-gated and outside the repository.

## Verification

- Focused mesh/project/TripoSR UI tests passed 49/49, including stable-Python preference, dependency-build ordering, and user-visible Windows/CUDA notes (10/10 TripoSR UI/setup checks).
- `node --check web/app.js` passed and PowerShell parsed `scripts/setup-triposr.ps1` without errors.
- The setup script was not executed; no packages or model weights were downloaded. No real TripoSR inference, target-PC test, slicer import, or print was performed.
- GitHub Actions [47600723338](https://github.com/clawahmed-web/abshdy/actions/runs/47600723338) passed Node tests, backup verification, Android APK build/offline-permission checks, source packaging, and preview publishing; OCR [47600723415](https://github.com/clawahmed-web/abshdy/actions/runs/47600723415) passed. Release [preview-1000fe30a259](https://github.com/clawahmed-web/abshdy/releases/tag/preview-1000fe30a259) contains the APK, source ZIP, and SHA-256 sums.

## Limits and next work

- Installation still depends on the locally chosen PyTorch/CUDA build and available Visual Studio C++ Build Tools. CPU surface extraction can be slow. TripoSR's upstream default reference is about 6 GB VRAM, so the owner's 4 GB RTX 3060 may need low-memory retries or CPU fallback; success is not guaranteed.
- Next: use the owner's local setup to run one real image, inspect the full editable mesh and its closure/scale, record runtime and quality, then continue flexible cuts/Boolean editing and print validation before returning to chat work.

Upstream references: [TripoSR installation and memory notes](https://github.com/VAST-AI-Research/TripoSR#installation), [torchmcubes build requirements and installation](https://github.com/tatsy/torchmcubes#install).

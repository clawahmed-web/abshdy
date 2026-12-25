# Inserted PATCH-065-M — optional local CPU PyTorch setup for TripoSR

## Implemented

- Added the Windows setup flag `-InstallCpuPyTorch`. If PyTorch cannot be imported in the isolated TripoSR environment and the owner chooses this flag, setup installs the official CPU-only PyTorch and TorchVision wheels, then checks that they import successfully.
- The existing GPU setup instructions remain the default. The CPU flag does not replace a working PyTorch install. The setup still asks before downloading official TripoSR source and model weights, and keeps both outside the repository.
- Added Arabic and English guidance with a copyable CPU setup command. The note says CPU reconstruction may be much slower than CUDA.
- Original PATCH numbering is unchanged. This is a setup option only; it does not claim that TripoSR is installed or that image inference works on the Lenovo or phone.

## Verification

- Focused TripoSR/UI tests: 13/13 passed locally.
- PowerShell parser: passed.
- Full Node CI, Android debug APK build, no-Internet-permission check, source packaging, and Preview publish: passed in [run 47626188005](https://github.com/clawahmed-web/abshdy/actions/runs/47626188005).
- Local OCR workflow: passed in [run 47626188040](https://github.com/clawahmed-web/abshdy/actions/runs/47626188040).
- Preview [preview-71975225a6b4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-71975225a6b4) contains the [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-Android-preview.apk), [full source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/Abshdy-V120-source.zip), and [SHA-256 checksums](https://github.com/clawahmed-web/abshdy/releases/download/preview-71975225a6b4/SHA256SUMS.txt).

## Remaining checks

- No CPU PyTorch installation, TripoSR weight download, real inference, mesh-quality review, target-device test, slicer import, or physical print was performed.
- PATCH-065-N is next. `main` remains unchanged.

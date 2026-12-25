# PATCH-067 — Apple and AMD graphics reporting

The local hardware status reports Apple Silicon unified memory, AMD graphics on Windows or Linux, and NVIDIA VRAM. Linux can report AMD's driver-provided memory measurement. Windows identifies the AMD adapter by PCI vendor ID and leaves its memory unmeasured. The Web status shows the matching label.

The probes follow [Apple's unified memory documentation](https://developer.apple.com/documentation/metal/choosing-a-resource-storage-mode-for-apple-gpus), the [AMD Linux driver's VRAM reporting](https://docs.kernel.org/5.16/gpu/amdgpu.html), and [Windows video controller PCI identifiers](https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-videocontroller).

## Verification

- 14/14 focused hardware tests and JavaScript syntax checks passed. Fixtures covered Apple Silicon, AMD on Linux and Windows, and NVIDIA preference. A Windows probe on the verification host detected NVIDIA and reported 6 GB of VRAM.
- [CI 47652616492](https://github.com/clawahmed-web/abshdy/actions/runs/47652616492), [OCR 47652616522](https://github.com/clawahmed-web/abshdy/actions/runs/47652616522), and [Preview preview-bd642646c064](https://github.com/clawahmed-web/abshdy/releases/tag/preview-bd642646c064) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-bd642646c064/SHA256SUMS.txt).

## Remaining

Physical Apple and AMD testing, Rosetta hardware identification, and Metal or ROCm inference remain open. The existing TripoSR CUDA checks continue to use NVIDIA measurements. Next: PATCH-068.

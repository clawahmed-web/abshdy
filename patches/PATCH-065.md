# Original PATCH-065 — TripoSR low-VRAM startup and inference timing

## What changed

- The local TripoSR image preflight reads total CUDA VRAM and uses a conservative chunk schedule: below 4 GB starts at 32; from 4 GB to under 6 GB tries 64 then 32; unknown or at least 6 GB keeps the existing 256, 128, 64, 32 order. CUDA out-of-memory retries still fall back to CPU.
- The local runner measures elapsed time around the TripoSR command attempts, including CUDA retries and CPU fallback, and returns that duration with the generated OBJ. The API exposes a bounded `X-Abshdy-3D-Inference-Ms` response header. The 3D page shows the measured duration in Arabic or English after a successful reconstruction.
- The UI receives only a transient response value. It does not write the duration or source image into project/chat storage.

## Validation

- Focused TripoSR runner tests passed 6/6; the TripoSR UI suite passed 11/11; local syntax checks passed for the server, runner, and app.
- The local authenticated reconstruction API test could not connect to the loopback server because Windows returned `EACCES`. GitHub CI [47608918556](https://github.com/clawahmed-web/abshdy/actions/runs/47608918556) passed syntax checks and 198/200 Node tests (2 skipped), backup verification, source packaging, Android APK build, and the no-Internet-permission check. OCR run [47608918574](https://github.com/clawahmed-web/abshdy/actions/runs/47608918574) passed.
- Preview [preview-3f740169e3e5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3f740169e3e5) includes the APK, source ZIP, and SHA-256 sums.

## Remaining work

- No TripoSR model weights or target-device inference were run. The displayed duration will become available after a successful local inference.
- Total VRAM is not peak model memory. Repeated latency runs and peak-memory measurement on each device remain open; the low-VRAM thresholds are conservative guidance, not a success or speed guarantee.
- No slicer import or physical print was tested. Continue the 3D editing and print path before returning to OCR and chat.

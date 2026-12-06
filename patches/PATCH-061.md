# Original PATCH-061 — container-aware CPU and RAM detection

## Implemented

- Added a testable resource detector that keeps host RAM visible while using a lower Linux cgroup v1/v2 memory limit as the effective RAM budget. It follows the current process cgroup path, including nested cgroups, and ignores unlimited or invalid values.
- CPU thread reporting now accounts for cgroup CPU quotas as well as Node's visible parallelism. Windows and other non-Linux hosts continue to use the system memory and visible CPU values without reading Linux cgroup files.
- The local status API returns effective and host RAM, memory source, CPU threads, and optional quota cores. Existing model-size suggestions use the effective RAM value. The status pill now displays CPU threads and labels container-limited RAM.

## Verification

- Focused hardware/mesh/print tests passed 42/42. Hardware fixtures cover nested and root cgroup v2, cgroup v1, unlimited/invalid limits, and Windows behavior.
- `node --check server.mjs`, `node --check web/app.js`, and `node --check lib/hardware-info.mjs` passed.
- GitHub Actions [47603703176](https://github.com/clawahmed-web/abshdy/actions/runs/47603703176) passed Node tests, backup verification, Android APK build/offline-permission checks, source packaging, and preview publishing; OCR [47603703157](https://github.com/clawahmed-web/abshdy/actions/runs/47603703157) passed. Release [preview-634e91e42906](https://github.com/clawahmed-web/abshdy/releases/tag/preview-634e91e42906) contains APK, source ZIP, and checksums. Cgroup fixtures are simulated; no target-device measurement or TripoSR inference was run.

## Next

- Original PATCH-062 is next: test NVIDIA VRAM reporting, including missing or failed `nvidia-smi`, and make the 4 GB low-memory constraint clear in local 3D guidance.

`main` remains unchanged. Original V120 numbering is unchanged.

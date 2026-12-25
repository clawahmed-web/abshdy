# Original PATCH-064 — explicit local model-fit advisory (CI and preview passed)

## Implemented

- Extracted the existing memory ceiling into a testable helper. Detected NVIDIA VRAM uses 80% as an approximate size ceiling; when VRAM is unknown, effective system RAM uses 35%. The API reports the basis, byte ceiling, reserved headroom, and advisory status.
- The recommendation now selects the largest already-installed model below that ceiling. Existing API consumers still receive the same recommendation name. The response states the estimate does not predict speed or exact GPU offload.
- No chat UI or model provider behavior changed. The 3D VRAM guidance from PATCH-063 remains separate from this general model-size estimate.

## Verification

- Hardware helper tests passed 10/10. node --check passed for server.mjs, lib/hardware-info.mjs, and both changed test files.
- The local /api/status integration test could not connect to loopback because Windows returned EACCES. CI [47607164682](https://github.com/clawahmed-web/abshdy/actions/runs/47607164682), OCR [47607164662](https://github.com/clawahmed-web/abshdy/actions/runs/47607164662), and release [preview-0b3af6a1381e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0b3af6a1381e) passed. The release contains APK, source ZIP, and checksums.
- No local Ollama model, target device, browser, or TripoSR inference was run.

## Next

- Original PATCH-065 is planned as model latency and memory benchmarking. Keep full local image-to-3D and editable print geometry ahead of chat feature work.

main remains unchanged. Original V120 numbering is unchanged.

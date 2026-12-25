# Original PATCH-063 — separate RAM and TripoSR VRAM guidance (CI and preview passed)

## Implemented

- Extracted deterministic hardware classification into a testable helper. General model guidance still uses effective system RAM; image-to-3D status independently reports whether detected NVIDIA VRAM is unknown, below the approximate 6 GB TripoSR reference, or at/above that reference.
- The local 3D photo note now shows this guidance in Arabic and English. It clarifies that a 4 GB GPU remains below the reference even with 16 GB host RAM, that 6 GB is not a guarantee, and that low host RAM can constrain CPU fallback. A live TripoSR runtime result takes precedence over the host VRAM estimate.
- No model, weights, or remote inference service was added.

## Verification

- The focused 3D/hardware suite passed 80/81;
- CI [47606237453](https://github.com/clawahmed-web/abshdy/actions/runs/47606237453) passed Node tests, backup verification, Android build, packaging, and preview publishing; OCR [47606237490](https://github.com/clawahmed-web/abshdy/actions/runs/47606237490) passed. Release [preview-279ce44ca0db](https://github.com/clawahmed-web/abshdy/releases/tag/preview-279ce44ca0db) contains the APK, source ZIP, and SHA-256 sums. No target RTX 3060 measurement or real TripoSR inference was run.
- No target RTX 3060 probe, real TripoSR inference, browser review, or print test was run.

## Next

- Original PATCH-064: make local model-size advice clearly advisory and document the assumptions it uses. Keep work focused on 3D readiness before chat enhancements.

main remains unchanged. Original V120 numbering is unchanged.

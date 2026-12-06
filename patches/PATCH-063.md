# Original PATCH-063 — separate RAM and TripoSR VRAM guidance

## Implemented

- Extracted deterministic hardware classification into a testable helper. General model guidance still uses effective system RAM; image-to-3D status independently reports whether detected NVIDIA VRAM is unknown, below the approximate 6 GB TripoSR reference, or at/above that reference.
- The local 3D photo note now shows this guidance in Arabic and English. It clarifies that a 4 GB GPU remains below the reference even with 16 GB host RAM, that 6 GB is not a guarantee, and that low host RAM can constrain CPU fallback. A live TripoSR runtime result takes precedence over the host VRAM estimate.
- No model, weights, or remote inference service was added.

## Verification

- The focused 3D/hardware suite passed 80/81; its only failure was the local status API test, which could not connect to loopback because of Windows EACCES. The hardware and TripoSR UI subset passed 18/18.
- The focused local /api/status integration test could not connect to loopback and failed with Windows EACCES; it is pending GitHub CI. The full CI and preview are pending.
- No target RTX 3060 probe, real TripoSR inference, browser review, or print test was run.

## Next

- Original PATCH-064: make local model-size advice clearly advisory and document the assumptions it uses. Keep work focused on 3D readiness before chat enhancements.

main remains unchanged. Original V120 numbering is unchanged.

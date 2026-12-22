# PATCH-070 — low/high hardware recommendation fixtures

## Scope

- Add synthetic low-end and high-end hardware fixtures for the existing local-model memory budget and recommendation functions.
- Cover NVIDIA VRAM precedence, system-RAM fallback, exact budget ceilings, a model one byte above the ceiling, unknown resources, and preservation of the installed-model array order.
- Keep recommendations explicitly advisory; no runtime or speed guarantee is inferred.

## Verification

- Added focused Node fixtures for low system RAM, low/high GPU VRAM, GPU-over-RAM precedence, exact fit/one-byte-over boundaries, unknown hardware, and malformed model metadata.
- Exact-head GitHub Actions has not completed at this handoff. Do not mark item 70 verified until Node tests and required CI jobs pass.
- No physical hardware measurement or model inference was performed.

## Safety

- No model downloads, model selection side effects, network routing, Android permissions, app automation, or device-control behavior changed.
- Banking, wallet, and payment applications remain excluded from automated interaction; unreviewed apps remain fail-closed.

## Next

1. Verify exact-head CI for this stacked candidate.
2. Fix any fixture or policy regression exposed by CI.
3. Complete PATCH-069 browser QA separately; it remains a prerequisite to accepting item 69.
4. Continue with the next incomplete original V120 item only after item 70's evidence is recorded.

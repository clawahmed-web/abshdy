# PATCH-070 — hardware recommendation fixtures

## Scope

- Cover conservative RAM-only recommendations for low-memory systems.
- Cover GPU-backed recommendations at low and high VRAM while host RAM differs, proving VRAM remains the selected budget basis.
- Verify the exact budget boundary: a model equal to the budget is eligible and a model just above it is not.
- Reject unknown hardware, invalid model lists, and missing, non-finite, zero, or negative model sizes.

## Implementation

Test-only change. The production recommendation algorithm and hardware budget fractions are unchanged.

## Verification

Exact-head Node/Android CI is pending. These fixtures prove deterministic selection behavior, not real inference speed, GPU offload, or successful operation on a physical device.

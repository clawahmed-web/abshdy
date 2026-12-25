# PATCH-069 — user model choice and recommendation transparency

## Scope

- Persist the user's explicit local Ollama model selection in the current browser using a dedicated localStorage key.
- Prefer a valid saved choice over the automatic memory-based suggestion; preserve a valid in-session choice if there is no saved preference.
- Explain whether the recommendation is based on detected GPU VRAM or effective system RAM and show the configured headroom.
- Provide a reset button to return to the current recommendation.
- Discard a saved choice if that model is no longer installed.

## Safety and limits

- The preference remains in the browser only; it is not sent to the server or synchronized between devices.
- Model-size fit remains advisory and does not guarantee runtime speed, GPU offload, or successful inference.
- This changes selection behavior only. It does not download models, add permissions, enable remote inference, or alter Android model selection.

## Verification

- Added pure unit tests for user-choice priority, current-choice preservation, recommendation fallback, invalid preferences, and empty model lists.
- Exact-head CI, browser visual QA, and Android review are pending. This patch is partial until those checks pass.

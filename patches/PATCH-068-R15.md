# PATCH-068-R15 — Transactional local model replacement

## Changes
- Import now streams the selected `.litertlm` file into the temporary app-private file with the existing size, free-space, expected-length, and SHA-256 checks.
- Before replacing the current model, the installed LiteRT-LM CPU runtime initializes the candidate from the temporary path.
- The current model file remains untouched until candidate initialization succeeds; replacement then uses the existing atomic move.
- A rejected or incompatible candidate is cleaned up and reports that the previous model was not replaced.
- Added a focused static policy test and wired it into the preview workflow.

## Verification
- Pending GitHub Actions for this commit sequence. This static policy test checks ordering and preservation invariants; it does not replace physical-device import and memory-pressure testing.
- Candidate initialization happens on the worker thread through the existing import flow. Low-memory behavior and large-model import duration still require real ARM64 handset acceptance.

## Scope
Changes remain on `chatgpt/patch-068-r12-emulator-install-gate`; `develop` and `main` are unchanged.

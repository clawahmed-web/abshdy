# PATCH-068-R16 — Cancel late model imports on activity teardown

## Changes
- The import status now distinguishes file copying from local runtime compatibility validation.
- If the activity is destroyed while LiteRT-LM initializes the temporary candidate, the import is aborted before the atomic replacement step.
- The temporary candidate is still removed in the import cleanup path; the prior model file is not committed over.
- Extended the focused static policy test to assert that the teardown guard precedes the atomic move.

## Verification
- Exact-head workflow [50655391929](https://github.com/clawahmed-web/abshdy/actions/runs/50655391929) passed: Node tests, Android preview builds/unit tests, model-import policy checks, and both strict-offline and unified emulator UI smoke jobs.
- Static policy coverage verifies control-flow ordering, not process-level out-of-memory behavior or real-device lifecycle timing.
- Physical ARM64 import and memory-pressure acceptance remain outstanding.

## Scope
Candidate branch only. No changes to `develop` or `main`.

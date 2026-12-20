# PATCH-068-R16 — Cancel late model imports on activity teardown

## Changes
- The import status now distinguishes file copying from local runtime compatibility validation.
- If the activity is destroyed while LiteRT-LM initializes the temporary candidate, the import is aborted before the atomic replacement step.
- The temporary candidate is still removed in the import cleanup path; the prior model file is not committed over.
- Extended the focused static policy test to assert that the teardown guard precedes the atomic move.

## Verification
- Pending GitHub Actions on the candidate branch.
- Static policy coverage verifies control-flow ordering, not process-level out-of-memory behavior or real-device lifecycle timing.
- Physical ARM64 import and memory-pressure acceptance remain outstanding.

## Scope
Candidate branch only. No changes to `develop` or `main`.

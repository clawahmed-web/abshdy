# PATCH-068-ENGINE-L2 — checklist row completeness

## Change
- Reject checklist rows with an empty or whitespace-only title.
- Keep duplicate-ID and safe-integer validation from L1 unchanged.
- Preserve status markers and first-non-verified selection.

## Tests
- Reject a checklist row with no title text.
- Reject a checklist row whose title contains only whitespace.
- Existing parser, summary, duplicate-ID and identifier-boundary tests remain in place.

## Verification
Exact-head GitHub Actions is required. No local execution is claimed.

## Next
Run focused autonomous-engine tests and the full Node suite. Then inspect PATCH-068-R9 exact CI/runtime evidence; Arabic semantic acceptance and strict emulator provisioning remain blockers. Do not enable generated-code execution or publish before required gates pass.

## Safety
Read-only planner only. No Android permission/app-control changes. Banking, wallet and payment apps remain excluded; no lock/accessibility bypass; unknown apps fail closed.

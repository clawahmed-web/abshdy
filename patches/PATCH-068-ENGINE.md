# PATCH-068-ENGINE — hybrid autonomous development engine foundation

Status: implemented scaffold; cloud CI trigger branch created; local-runner verification pending.

## Implemented
- Added a Node.js ledger reader for the V120 checklist, progress counts and first non-verified item.
- Added status, resume and doctor commands with a durable checkpoint outside the repository checkout.
- Checkpoint stores only repository/branch/commit identifiers, checklist counts, next item and timestamps.
- Added a loopback-only Ollama version probe for the Windows runner; Ollama remains optional for verification.
- Added a GitHub Actions workflow with cloud, local and hybrid dispatch targets. Cloud uses a hosted Ubuntu runner; local uses a Windows self-hosted runner with the `abshdy-local` label.
- Added focused unit tests and setup/security documentation.
- Workflow permissions are read-only. It cannot push, commit, merge, or execute AI-generated source changes.

## Verification
- Four focused unit tests added for ledger parsing, status counts, empty/complete ledgers and next-action extraction.
- Full Node test suite, workflow execution and backup verification have not yet run from this branch.
- Windows self-hosted runner is not yet registered; the local/hybrid workflow cannot complete until the owner registers and starts it.
- No Android, model inference, microphone or device acceptance claim is made.

## Safety boundary
The current engine is a resumable planner/checkpoint/verification foundation, not yet an autonomous code-writing agent. AGENTS.md requires review and explicit approval of the Docker execution boundary before code execution is enabled. This patch preserves that restriction, local-only inference, loopback Ollama, and no automatic merge to main.

## Next
Review and run the cloud workflow first. Register the Windows self-hosted runner under a least-privilege account, then run the hybrid workflow. Review the existing Docker runner and approve its isolation boundary before implementing any patch-application adapter. Do not promote the R9 candidate until its bilingual offline runtime acceptance gate passes.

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


## Checkpoint continuity hardening — 2026-12-19

The first implementation wrote a checkpoint but did not distinguish a genuinely resumable checkpoint from a missing, malformed, foreign-repository or different-branch checkpoint. Added explicit schema/repository/branch/40-character commit validation and a continuity report. Resume now reports whether it reused a valid checkpoint for the same branch, whether HEAD advanced, and the prior next-item ID; the current ledger is still re-read so stale item counts are never trusted. Added focused regressions for valid continuation, branch mismatch, repository mismatch, missing state and malformed SHAs.

Verification: cloud workflow [run 50467640089](https://github.com/clawahmed-web/abshdy/actions/runs/50467640089) passed after the two new checkpoint-continuity tests were added; its cloud job ran the full Node project suite and generated the checkpoint report. The local Windows runner job was skipped because this was a pull-request event. Follow-up push workflow [run 50467656545](https://github.com/clawahmed-web/abshdy/actions/runs/50467656545) also completed successfully, including the full Node suite and checkpoint report generation. The broader V120 preview workflow [run 50467656534](https://github.com/clawahmed-web/abshdy/actions/runs/50467656534) has passed its Node test/backup/package steps; Android preview is still running. No Windows runner, Docker isolation, Android handset, or physical phone test is claimed.

Next: verify the new tests in CI, then inspect the local Docker runner boundary and R9 runtime gate. Keep generated-code application disabled until the owner explicitly approves the reviewed isolation boundary.

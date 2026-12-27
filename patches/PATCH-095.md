# PATCH-095 — read-only lock inspection

## Changes
- Add a read-only inspector for the data-directory lock.
- Distinguish absent, incomplete, malformed, invalid, unsafe and structurally valid owner records.
- Never expose the ownership token, probe PID liveness, remove files or infer that a valid owner is stale.
- Add deterministic filesystem tests for the reported states and symlink rejection.

## Verification
- Exact-head Node, backup/source packaging, Android and Chromium Actions are required.
- No local execution is claimed in this handoff.

## Operational boundary
A structurally valid owner record does not prove the process is alive. PID reuse, containers and network filesystems make automated stale-lock decisions unsafe. Inspection is advisory only; recovery remains an operator action after independently confirming the process is stopped.

## Safety
No Android permissions or app-control behavior changed. Banking, wallet and payment apps remain excluded; no lock or accessibility bypass.

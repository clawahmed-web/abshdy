# PATCH-098 — deterministic worker signal integration CI

## Changes
- Replace generated child-process source and stdout sentinel polling with a dedicated fixture process and IPC readiness/abort messages.
- Register the abort acknowledgement and close wait before delivering SIGINT/SIGTERM, avoiding output-buffer timing races.
- Increase the per-case timeout while retaining a hard child-process cleanup deadline.
- Remove the duplicate exact-16-KiB owner-record test accidentally introduced in PATCH-097.
- Strengthen the oversized-record regression to assert the diagnostic leaves the file byte-for-byte unchanged.

## Verification
- PATCH-097's exact-head Node job reached test 317 and failed both spawned-process signal cases with the 8-second test timeout; the workflow was then cancelled. Earlier tests through 316 passed in that attempt, but the complete suite did not pass.
- PATCH-097 Android passed; preview publication was skipped by workflow conditions.
- PATCH-098 exact-head Node, backup/source packaging, Android and Chromium Actions are required. No local execution is claimed.

## Limitations and safety
- The signal fixture validates OS signal delivery to a controlled Node child, not the full worker, live Ollama, remote scheduler or a physical handset.
- Windows skips POSIX signal semantics.
- No Android permissions or app-control behavior changed. Banking, wallet and payment apps remain excluded; no lock/accessibility bypass.

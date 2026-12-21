# PATCH-068-R17 — Isolate concurrent model imports and expose copy progress

## Changes
- Replace the shared fixed `local-model.import` path with a unique app-private temporary candidate for every import attempt. A still-running worker from a destroyed Activity can no longer truncate or delete the temporary file used by a newly created Activity. A process-wide lock serializes candidate initialization across Activity recreation so two large models are not initialized concurrently. If teardown happens after copying but before validation starts, an early guard exits before closing the current engine or allocating the candidate.
- Keep each candidate isolated until size, free-space, expected-length, SHA-256 and LiteRT-LM initialization checks complete; the existing model is still replaced only by the final atomic move.
- Report bilingual copy progress at 32 MiB intervals. When the document provider reports a reliable size, show a percentage; otherwise show the copied MiB count. Progress callbacks are throttled to avoid flooding the main thread.
- Extend the static model-import policy suite with assertions for unique candidate paths, cross-Activity serialization, early teardown, cleanup and bounded progress reporting.

## Verification
- PATCH-068-R16 exact-head workflow [50655391929](https://github.com/clawahmed-web/abshdy/actions/runs/50655391929) completed successfully: Node tests, Android builds/unit tests, import-policy checks, and strict-offline plus unified emulator UI smoke tests all passed.
- PATCH-068-R17 exact-head workflow [50687893417](https://github.com/clawahmed-web/abshdy/actions/runs/50687893417) completed successfully. `node-tests` passed syntax, full `npm test`, Python compilation, Android smoke/seed/model-import policy tests, backup verification and source packaging. `android-preview` passed debug and unified APK builds, bundled-model, identity, permission checks and model-candidate upload. Both strict-offline and unified fresh-emulator UI smoke jobs passed. Preview publishing was correctly skipped for this candidate.
- This validates CI/emulator behavior, not two real overlapping Activity lifetimes, live Android document providers, physical ARM64 import, or low-storage/memory-pressure behavior.

## Scope
Candidate branch only. No changes to `develop` or `main`; do not promote before exact-head CI and physical-device acceptance.

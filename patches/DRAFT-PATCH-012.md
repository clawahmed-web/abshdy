# Draft Patch 012 — image upload size boundary

State: implementation of regression coverage uploaded on isolated branch; full integration verification pending. Do not increment the completed patch count or merge until tests pass.

- Added boundary regression for exactly 8 MiB and 8 MiB + 1 byte across regular chat, streaming chat, and OCR.
- Checks rejection occurs before model/OCR invocation or persisted data mutation; accepted boundary uses mocked model/OCR and verifies image bytes are not persisted.
- Uses synthetic size/signature fixtures, not real image recognition accuracy tests.
- New test block parsed successfully as JavaScript. The full Node integration suite has not run in this environment because the private repository cannot be cloned into the execution container. Run `npm test` from the complete checkout and inspect actual test output. Real model/OCR testing remains open.
- After a passing run, reconcile with latest develop (do not overwrite Codex work), finalize PATCH-012.md and the checklist/status/changelog with actual results, then proceed to the next unfinished patch.

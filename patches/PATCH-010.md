# Patch 010 — Context-limit continuation

Date: 2026-12-03
State: complete after local checks; committed and synchronized as its own fast-forward commit on `develop`.

## Delivered

- Detects recognizable model-provider errors that indicate a context length/window limit and returns a structured flag to the chat UI.
- Shows a bilingual limit notice and an explicit “Continue in a new chat” action; ordinary new chats remain blank unless the user chooses continuation.
- Creates a new conversation in the same project, copying up to the latest 16 user/assistant messages and 12,000 characters with fresh message IDs and remapped reply references.
- Keeps the original conversation unchanged. The new chat identifies its source, warns when older text was omitted, and notes that image attachments are not transferred.
- Excludes the immediate source conversation from automatic project recall in the continuation chat so its copied history is not added a second time.
- Added `patches/DETAILED_PLAN.md`, a detailed scope and acceptance-check list for all 120 work items with current verified status.

## Checks

- `npm test`: PASS — 20 tests, 20 passed, 0 failed.
- Package command repeated the tests and passed six JavaScript syntax checks.
- Integration test verifies an upstream context-limit error is flagged, the handoff retains same-project recent messages, the source remains unchanged, and the next model request receives transferred history.
- `git diff --check`: PASS.
- Remote synchronization used a new fast-forward commit on `develop`; `main` remains unchanged.

## Still open

- Detection depends on recognizable provider error wording; browser visual and accessibility review remains open.
- The handoff is bounded to 16 messages and 12,000 characters. Older messages may be omitted, and raw image bytes are not retained or transferred.
- The independent V1 backup restore drill, Android QA, live model checks, and other V120 plan items remain open.

## Next

Patch 011: perform an independent V1 backup restore drill and record the result.

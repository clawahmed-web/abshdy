# Patch 017 — Conversation archive and restore

Date: 2026-12-04  
State: Implemented; CI verification pending; browser review remains open.

## Delivered

- Added owner-scoped reversible archiving with an archived timestamp. Existing conversations remain stored and available for restoration.
- Added an archive-list filter and a toolbar action that changes between Archive and Restore.
- Kept permanent DELETE separate from archiving.
- Added API coverage for rejecting non-boolean archive state, hiding archived chats from the recent list, listing them in the archive, restoring them, and retaining the conversation.

## Verification

- Node suite, syntax checks, backup restore, and Android preview build: pending this commit's CI.
- Browser layout, keyboard/screen-reader review, and real archive/export flow: not verified.

## Next

Record CI evidence, then continue original Patch 018. Finish browser QA and Markdown export verification in a later UI-focused pass.

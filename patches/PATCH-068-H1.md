# PATCH-068-H1 — manual cross-device chat transfer

H1 introduces manual local text history transfer between Android and authenticated Web using versioned JSON (up to 40 messages, 6000 characters each, 1.5 MB file). Explicit file picker and consent. No automatic network sync, no credentials/settings/attachments exported, no model execution during import. Web import creates a new conversation owned by the current account; Android import requires an empty history and rechecks before applying. Files are plaintext: user must store and transfer securely. Tests cover validation, limits, owner isolation and preserving existing chats. Candidate runs 49676742972 (Node and Android) and 49676742899 (Chromium) passed; physical file-picker/round-trip QA pending.

G6 candidate CI 49675296636 passed Node (including real loopback TLS fixture) and Android; Chromium 49675296701 passed. Promoted ca827b2 to develop. G5 unified APK publication 49675131129 succeeded. Physical phone/real assistant QA remains pending.

Next H2: encrypted transfer and safe non-destructive conflict handling; automatic device sync is not yet implemented.

H1 reconciled candidate 49681959740 (Node and Android) and 49681959800 (Chromium) passed; promoted ad078ba to develop. Release and physical handset checks pending.

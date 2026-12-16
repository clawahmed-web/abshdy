# PATCH-068-H2 — encrypted transfer and non-destructive merge

H2 implements encrypted text transfer using AES-256-GCM, random 16-byte salt, random 12-byte nonce, PBKDF2-HMAC-SHA256 at 600,000 iterations and authenticated fixed version header. Shared binary .abchat format; passphrase 12–128 printable ASCII characters for Android/Web consistency, never intentionally persisted or sent. Old plaintext import remains possible after explicit warning. Android merge accepts identical histories or exact prefix extensions only; conflicts leave local history untouched. Web import still creates a new conversation. Independent Python-generated interop vector is tested on both implementations, plus tamper/wrong-passphrase and merge checks. No cloud sync or real handset validation yet. Candidate CI pending.

H1 reconciled candidate 49681959740 (Node and Android) and 49681959800 (Chromium) passed; promoted ad078ba to develop. Release and physical handset checks pending.

Next: verify CI and actual cross-device import/export, then authenticated opt-in LAN sync.
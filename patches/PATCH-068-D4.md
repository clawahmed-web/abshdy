# Inserted PATCH-068-D4 — settings center and user-driven integrations

D4 adds settings center with actual model-file/free-space/microphone status, Android app permission settings, persisted dictation language and opt-out switches for text handoff, external browser and launching apps. Adds explicit Google browser search, manual copy-and-open ChatGPT from current draft, ordinary number dialer (never calls automatically), and app-info handoff for selected installed apps. Three JVM policy test groups validate search encoding, phone number validation and settings gating. No direct Internet permission, no OpenAI API, no accessibility automation, no background collection or auto-send. Real device and CI pending. G connected transport and in-app controls remain separate.

Next D5 desktop/Web interface, D6 real UI QA, then secure G bridge in the approved sequence.

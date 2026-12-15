# Inserted PATCH-068-D2 — Home dashboard and native navigation

Adds a native four-page shell (Home/Dashboard, Chat, Tools, Settings) with bottom navigation and Home back behavior. Dashboard shows actual operation state, local history count and model-file readiness without claiming inference was verified. Tools reuse existing camera/screenshot, dictation and explicit command flow; settings retain model import/delete, chat clearing and appearance. Chat draft survives page switches; voice stops when leaving chat. Keyboard and short-height layouts compact Chat; themes apply to all pages. Four JVM policy test groups cover navigation, readiness, vision gating and compact layout. No new permissions or memory features. CI and physical-device UI tests pending.

## Verification
Source and tests added; Android CI must pass before accepting this APK. No emulator/physical UI screenshots or runtime navigation tests performed in this session. Next: D3 animated character refinement; then D4 settings/navigation polish, D5 web UI, D6 layout QA. Owner requests UI first; E remains on hold.

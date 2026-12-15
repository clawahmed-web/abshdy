# Inserted PATCH-068-G3 — scoped app actions and permissions

G3 adds per-action opt-in permissions for SMS and email drafts, calendar event editor, and map search, available in both variants. Android's fixed official intents hand off only user-entered, validated and individually confirmed fields; final send/save/navigation remains in the receiving app. Existing app-launch/sharing settings are enforced at dispatch; peer bridge can now be disabled centrally and an active request cancelled. Local rolling handoff audit contains only timestamp/action/outcome (30 entries) and can be cleared; chooser launch is not evidence of task completion. No new Android permissions, accessibility automation, background control, remote tool execution, or actual messaging/calendar-write privileges. Three JVM policy test groups cover gates, bounds and metadata-only log. Device app compatibility and CI pending.

G1A develop publication [49637591428](https://github.com/clawahmed-web/abshdy/actions/runs/49637591428) succeeded; both APKs and checksums exist at preview-8437d1ccf7bb.

G2 candidate [49638239134](https://github.com/clawahmed-web/abshdy/actions/runs/49638239134) passed Node, Android and dual-APK checks; [Chromium 49638239534](https://github.com/clawahmed-web/abshdy/actions/runs/49638239534) passed. Promoted d3d04dc to develop. Actual TLS peer/device integration is pending.

Next: verify candidate and real handset intent handlers; review G4 connected build and remaining secure app adapters. ChatGPT handoff stays manual. Offline APK retains no INTERNET permission.

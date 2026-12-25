# Inserted PATCH-068-G5 — capability-aware task routing

G5 introduces a task router in chat and Tools. Local is always the default. Wikipedia, paired peer and manual ChatGPT handoff are offered only if enabled, compatible and the draft fits the chosen provider limits; recheck draft and capabilities at selection. Each external path still uses existing review and confirmation. Local fallback on lookup/peer failure or expired peer session requires explicit confirmation and restores only a draft, never silently sends or executes. Source attribution remains in Wikipedia and peer result dialogs. No automatic external routing, paid inference, or new OS permissions. Three JVM test groups cover provider availability, default route and bounded fallback. Candidate CI and phone interaction QA pending.

G4 candidate [49653232126](https://github.com/clawahmed-web/abshdy/actions/runs/49653232126) passed Node and Android build/unit/model/permission checks; browser [49653232231](https://github.com/clawahmed-web/abshdy/actions/runs/49653232231) passed. Promoted 04a8943 to develop; publication and handset runtime/migration QA pending.

Next G6: integration, revocation, network and handset validation; one public APK remains the policy.

G5 candidate run 49663951834 passed Node and Android checks and was promoted to develop. G4 unified release run 49663564106 passed publication; one APK at preview-04a8943c9b6f. Physical device QA remains pending.

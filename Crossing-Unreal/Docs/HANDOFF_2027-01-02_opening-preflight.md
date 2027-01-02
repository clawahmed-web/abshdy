# Crossing opening preflight handoff — 2027-01-02

Scope: `Crossing-Unreal/` only.
Branch: `work/crossing-opening-preflight-handoff-20270102`
Base: `crossing-unreal` at `9f030c3c55eea914f639a7aebba9e411220f3301`.

## Source-of-truth audit
Re-read AGENTS.md, PROGRESS.md, Docs/PATCH_PLAN_100.md, Docs/WORLD_PLAN.md, Docs/CAMPAIGN_V2.md, Design/ChapterGraph.json and Docs/OPENING_DEMO.md.

The current approved visual opening is farm, canal/reflection, desert, city walls, woman, guards, prison and palace. The older market graph remains a prototype, not the canonical opening. The user remains the story author; this branch adds no scenes, dialogue, choices or events.

## Existing technical boundary
- OPENING_DEMO.md describes a source prototype and a manual UE5.9 saved-map/PIE sequence.
- Tools/verify_opening_report.py fails closed unless both Crossing.Opening.CheckpointIO and Crossing.Opening.Playable report success, and still requires manual visual acceptance.
- The current docs do not prove a saved OpeningDemo .umap, real rigged Khaled, UE compile, PIE pass, EXE or APK.
- A local git clone attempt was blocked by DNS/network resolution; no local source tests were run in this cycle.

## Resume
1. Re-fetch latest crossing-unreal HEAD and inspect current opening asset manifest and report generator.
2. Use a safe branch from that exact HEAD.
3. Implement only a data/tooling improvement that can be tested against the repository's actual fixture; do not invent story content.
4. Run Python tests on the exact branch SHA. Keep UE5.9 compile, saved-map, PIE, Windows packaging and Android packaging as separate unverified gates until executed on Windows with the engine and assets.

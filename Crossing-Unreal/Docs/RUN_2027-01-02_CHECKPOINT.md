# Crossing run checkpoint — 2027-01-02

## Starting point
- Scope: `Crossing-Unreal/` only.
- Source branch: `crossing-unreal`
- Starting SHA: `9f030c3c55eea914f639a7aebba9e411220f3301`
- Work branch: `work/crossing-run-20270102-opening-demo-checkpoint`

## Direction checked
- Follow `AGENTS.md`, `Docs/PATCH_PLAN_100.md`, `Docs/WORLD_PLAN.md`, `Docs/CAMPAIGN_V2.md`, and `Design/ChapterGraph.json`.
- Campaign V2 and `Design/CampaignOpening.json` supersede the legacy market graph as the canonical opening direction; preserve the legacy graph as a prototype.
- Khaled remains the player character. The user is the story author: this run adds no scenes, dialogue, or plot events.
- Prioritize an authored farm/canal/desert/city opening and real replaceable human assets over further placeholder expansion.

## Evidence and limits
- Branch ref resolves to the starting SHA above.
- No GitHub Actions run is associated with that SHA.
- Existing progress reports describe source scaffolding and greybox/proxy work, but no fully accepted patch, playable UE level, or executable.
- Unreal compilation, editor/PIE, Windows build, Android build, and visual gameplay were not run in this environment.

## Resume
Inspect the newest batch/handoff and `Docs/OPENING_DEMO.md` on this branch, then implement a self-contained source/data validation improvement inside this folder. Do not mark it accepted until the corresponding validation and Unreal runtime gates pass.

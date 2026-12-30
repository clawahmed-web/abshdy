# Crossing Opening Runner evidence checkpoint — 2026-12-30 19:15 Africa/Cairo

## Scope
All retained changes for this checkpoint are under `Crossing-Unreal/`. No campaign/story JSON, dialogue, scene text or narrative outcomes were changed.

## Repository and PR review
- PR #62 remains open and unmerged, targeting `crossing-unreal`.
- The PR description currently records the PowerShell runner and its preflight checks.
- Related OpeningDemo work exists in separate PRs #59, #60 and #61. They are separate branches/stacked changes and must not be treated as part of PR #62 or as merged into `crossing-unreal`.
- Do not merge any PR without explicit owner approval; inspect each PR's base/head dependency chain before proposing integration.

## Runner source reviewed
`Tools/run_campaign_opening_validation.ps1`:
- Resolves a concrete Python command before changing process environment state.
- Rejects Alias and Function command types.
- Checks CampaignOpening.json, the tests directory and validator file.
- Sets process-scoped PYTHONPATH for unittest discovery and validator execution.
- Checks both native exit codes and restores the prior PYTHONPATH in a finally block.

## Verification boundary
- No Windows PowerShell 5.1 or PowerShell 7 execution was available in this run.
- No exact-head GitHub Actions run was found for the latest PR #62 candidate in the inspected evidence.
- Earlier isolated Python validator tests do not validate this PowerShell wrapper.
- No Unreal 5.9 compile, map creation, PIE, visual acceptance, EXE or APK is claimed.

## Next executable checkpoint
1. Run the wrapper on Windows PowerShell 5.1 and PowerShell 7.
2. Capture the exact branch SHA and full output.
3. Fix any failing wrapper behavior before adding features.
4. Run the seven campaign validator tests and validate the committed CampaignOpening.json on that exact SHA.
5. Separately inspect PR #59–#61 dependency/base relationships; do not combine branches by assumption.
6. Proceed to Unreal project/map preflight only when the actual UE5.9 installation and required project assets are available.

## World and authorship constraints
Follow `AGENTS.md`, `Docs/WORLD_PLAN.md` and `Docs/CAMPAIGN_V2.md`. The 20-dimension, 150-timeline and 1000-decision targets are design scope, not finished narrative content. The user remains the author of all scenes and dialogue. Prioritize a visually credible playable opening over speculative story expansion.

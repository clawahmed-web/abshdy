# Crossing opening validation handoff — 2026-12-30 20:13 Africa/Cairo

Scope: `Crossing-Unreal/` only. Target branch: `crossing-unreal`.
PR #62 is open and unmerged. Current PR head: `f0a49fce1190bfea6a2cc5ba7fb2e854e812d9e9`.
Current GitHub mergeability check: `true` at the latest inspection.

## Reviewed project contract
- Read `AGENTS.md`, `PROGRESS.md`, the 100-patch plan, world plan, Campaign V2 and ChapterGraph.
- Follow the approved Campaign V2 opening, not the preserved legacy market graph.
- User remains the story author; no narrative scenes, dialogue or new plot events were authored.
- Prioritize a visually credible Windows opening demo with controllable Khaled and real UE map/runtime evidence.

## Current PR #62 contents
- Read-only CampaignOpening validator and seven regression cases.
- PowerShell wrapper validates the committed CampaignOpening JSON and runs the tests.
- Wrapper resolves a concrete Python executable, checks required paths before changing process environment, and restores process-scoped PYTHONPATH in a finally path.
- Changes remain inside Crossing-Unreal.

## Verification boundary
- No workflow run or combined status exists for exact head `f0a49fce1190bfea6a2cc5ba7fb2e854e812d9e9`.
- PowerShell 5.1 and PowerShell 7 have not been executed in a Windows environment during this run.
- No UE5.9 compile, saved map, PIE, playable demo, EXE or APK is claimed.
- Previous isolated Python validator tests do not validate the PowerShell wrapper.

## Resume
1. Execute `Tools/run_campaign_opening_validation.ps1` on Windows PowerShell 5.1 and PowerShell 7.
2. Fix any runtime failure before adding more validation code.
3. Recheck PR mergeability and base branch.
4. Move to UE5.9 preflight and OpeningDemo map assembly; prioritize the actual farm/canal/desert/city opening and replaceable human Khaled.
5. Record exact source/assets and engine acceptance separately.

No PR merge or main-branch change is authorized.

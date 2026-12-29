# Crossing duplicate-key regression handoff — 2026-12-29

Branch: `work/crossing-campaign-parser-regressions-20261229`
Base: `21ba22489f2f14b3e091d7aa079eb84529e6abb0` (PR #56 head)
PR #57: https://github.com/clawahmed-web/abshdy/pull/57

## Delivered
- Nested-object and later-array-item duplicate JSON key regression tests.
- Positive case for same key names in separate objects.
- All changes remain inside `Crossing-Unreal/`; no campaign story content changed.

## Exact-source verification
The exact Git blob contents were retrieved and matched before execution:
- Validator `Crossing-Unreal/Tools/Validate-CampaignOpening.py`: `614e0b0dbff501ee5efe3f051b40d15d5881557d`.
- Existing CampaignOpening tests: `d30e299be22db036db418500739b6e89cd7d0e11`.
- New duplicate-key regressions: `995cb9e3969c2d9c8f2fc86110f47c6d0dc026a9`.
- Owner-authored CampaignOpening JSON: `09882a646fb2f212d5be516105832f86a6011291`.

Isolated Python 3.13 execution:
- CampaignOpening test modules: 13 passed, 0 failures, 0 errors.
- Validator CLI against exact CampaignOpening JSON: exit code 0.
- This was not a GitHub Actions run and is not Unreal acceptance.

## Still not accepted
No UE5.9 compile, PIE, saved map, rigged human asset, visual QA or playable Opening Demo is claimed. Legacy ChapterGraph remains a prototype; Campaign V2 is the approved opening source. No narrative/dialogue/ending content was authored.

## Resume
Next priority is the visible Opening Demo integration and evidence for UE5.9 availability. Keep user-authored CampaignOpening data unchanged.

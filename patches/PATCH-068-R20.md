# PATCH-068-R20 — dominant-script selection for mixed-language TTS

## Change
- Replace the previous any-Arabic-character heuristic with a deterministic supported-script count.
- Arabic is selected when Arabic letters are present and are at least half the Latin-letter count (at least one third of the combined supported letters).
- Recognize Arabic Extended-B letters (U+0870–U+089F) alongside the Arabic blocks already handled.
- Keep the existing R19 installed/offline voice eligibility predicate unchanged.

## Regression coverage
- Arabic-dominant mixed reply selects Arabic.
- English-dominant mixed reply selects English even when it contains a short Arabic phrase.
- Longer English replies with a brief Arabic phrase stay English.
- Arabic-dominant reply containing an English product/name stays Arabic.
- Arabic Extended-B letters are recognized.
- Existing R19 eligibility, recognition-error, chunk-boundary and surrogate-pair tests remain in the same JVM suite.

## Verification status
- Source and JVM test changes committed to the candidate branch.
- Exact-head GitHub Actions is expected from the existing `chatgpt/patch-*` push workflow; results must be checked before acceptance.
- No physical-device/acoustic TTS quality claim. This is a script-selection heuristic, not language identification for every sentence or per-word voice switching.
- Candidate branch only. No merge to `develop` or `main`, and no preview release.

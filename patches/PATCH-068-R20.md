# PATCH-068-R20 — dominant-script selection for mixed-language TTS

## Change
- Replace the previous any-Arabic-character heuristic with a deterministic supported-script count.
- Arabic is selected when Arabic letters are present and are at least half the Latin-letter count (at least one third of the combined supported letters).
- Recognize Arabic Extended-B letters (U+0870–U+089F) alongside the Arabic blocks already handled.
- Check Arabic block membership before JDK letter classification so older Unicode tables in Android/CI toolchains do not silently drop Extended-B characters.
- Keep the existing R19 installed/offline voice eligibility predicate unchanged.

## Regression coverage
- Arabic-dominant mixed reply selects Arabic.
- English-dominant mixed reply selects English even when it contains a short Arabic phrase.
- Longer English replies with a brief Arabic phrase stay English.
- Arabic-dominant reply containing an English product/name stays Arabic.
- Arabic Extended-B block characters are counted consistently across JDK Unicode versions.
- Existing R19 eligibility, recognition-error, chunk-boundary and surrogate-pair tests remain in the same JVM suite.

## Verification status
- Initial exact-head CI run: Node/Python/backup/source-packaging checks passed; Android unit suite reported 94/95 with the Extended-B regression failing because the runner JDK's Character.isLetter did not classify the newly assigned block character.
- Corrected implementation to classify the explicit Arabic block range before relying on Latin character ranges.
- Re-run exact-head CI before accepting this patch; APK verification was skipped in the failed initial run.
- No physical-device/acoustic TTS quality claim. This is a script-selection heuristic, not language identification for every sentence or per-word voice switching.
- Candidate branch only. No merge to develop or main, and no preview release.

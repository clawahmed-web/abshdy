# PATCH-068-R20 — dominant-script selection for mixed-language TTS

## Change
- Replace the previous any-Arabic-character heuristic with deterministic counts of supported Arabic and ASCII Latin letters.
- Arabic is selected when it contributes at least one third of supported letters (Arabic count is at least half the Latin count).
- Ignore Arabic punctuation and Arabic-Indic digits; they must not force Arabic TTS.
- Recognize Arabic Extended-B letter ranges U+0870–U+088E and U+0892–U+0896 explicitly because older JDK Unicode tables may not classify these characters.
- Keep the existing R19 installed/offline voice eligibility predicate unchanged.

## Regression coverage
- Arabic-dominant mixed reply selects Arabic.
- English-dominant mixed reply selects English despite a short Arabic phrase.
- Longer English replies with a brief Arabic phrase stay English.
- Arabic-dominant reply containing an English product/name stays Arabic.
- Arabic punctuation and Arabic-Indic digits do not count as Arabic letters.
- Arabic Extended-B letter U+0870 is counted even on older JDK Unicode tables.
- Existing R19 eligibility, recognition-error, chunk-boundary and surrogate-pair tests remain in the JVM suite.

## Verification — exact candidate head
- Candidate head tested: `b14950b5ace39897f557685a86687bf4a1006257`.
- GitHub Actions run [50841913560](https://github.com/clawahmed-web/abshdy/actions/runs/50841913560) completed successfully.
- Node tests, Python Android policy checks, backup verification and full source packaging passed.
- Android debug APK build and unified APK build passed.
- Bundled model presence/integrity and both APK permission/package checks passed.
- Strict-offline emulator UI smoke passed.
- Unified emulator UI smoke passed.
- The CI-only offline regression APK and unified preview APK artifacts were uploaded. They are temporary workflow artifacts, not a published release.
- No physical-device acoustic TTS quality claim. This is script selection, not full language identification or per-word voice switching.

## Earlier failures and corrections
- Run 541: the first Extended-B test was not recognized by the runner JDK.
- Run 543: the first correction counted Arabic punctuation/digits as letters; the JVM suite exposed the regression.
- The final candidate explicitly recognizes the relevant Extended-B letter ranges while requiring `Character.isLetter` for the older Arabic blocks, excluding punctuation and digits. Exact-head CI above passed.

## Promotion status
- PR #13 remains a draft candidate based on `chatgpt/patch-068-r19-offline-voice-policy`.
- No merge into `develop` or `main`; no preview release.
- R20's CI result does not establish physical handset TTS voice availability or acoustic quality.

# PATCH-068-R21 — count Arabic letters, not punctuation

## Finding
The R20 exact-head run 50773854042 exposed two JVM failures in addition to the earlier Extended-B issue. The classifier counted every code unit in Arabic Unicode blocks, so Arabic punctuation and Arabic-Indic digits incorrectly increased the Arabic score. The existing test `Hello، ١٢٣` reproduced the problem.

## Change
- Count Arabic characters only when the runtime classifies them as letters.
- Preserve an explicit compatibility range for Arabic Extended-B letters U+0870–U+088E because older Android/CI JDK Unicode tables may not classify those assigned characters.
- Keep Latin counting restricted to A–Z/a–z.
- Keep R19's fail-closed offline voice eligibility predicate unchanged.

## Regression coverage
- Existing Arabic/English and mixed-script tests.
- Arabic punctuation and Arabic-Indic digits do not bias a mostly-English utterance.
- Arabic-dominant text remains Arabic despite punctuation and digits.
- Extended-B compatibility remains covered.

## Verification
- R20 run [50773854042](https://github.com/clawahmed-web/abshdy/actions/runs/50773854042) failed Android JVM tests: 95 tests, 2 failures; Node, Python policy, backup and source packaging passed. APK checks were skipped.
- R21 source and regression tests committed; exact-head CI has not yet been confirmed.
- No physical-device or acoustic TTS claim.
- Candidate branch only; do not merge to develop/main or publish a preview.

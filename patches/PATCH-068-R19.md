# PATCH-068-R19 — unify offline TTS voice eligibility

## Changes
- Extracted one fail-closed predicate for installed offline voice eligibility.
- Both the setup dialog's Arabic/English availability report and actual speech selection use the same predicate.
- Eligibility requires an exact language match (case-insensitive), no network requirement, and absence of Android's `notInstalled` feature marker.
- Added JVM regression cases for valid local voices, language mismatch, network-required voices, missing-install marker, case variation, and blank requested language.

## Verification
- Exact-head run [50761709282](https://github.com/clawahmed-web/abshdy/actions/runs/50761709282) completed successfully.
- Node tests, Python Android policy checks, backup verification, and full source packaging passed.
- Android debug and unified APK builds, JVM tests, bundled model checks, and package/permission checks passed.
- Both emulator UI smoke jobs passed: strict-offline and unified.
- The earlier run [50714762779](https://github.com/clawahmed-web/abshdy/actions/runs/50714762779) verified the R18 base; its failure-evidence artifact was superseded by the successful R18 rerun.

## Limits and safety
- Device voice enumeration is not an acoustic quality test. No microphone, physical ARM64, or live SAF provider test is claimed.
- Speech remains explicitly user-triggered and on-device only; no remote recognition or TTS fallback was added.
- Banking, wallet and payment apps remain excluded from automated interaction; unknown apps remain fail-closed.
- Candidate branch only; no develop/main modification or PR merge.

# PATCH-068-R19 — unify offline TTS voice eligibility

## Changes
- Extracted one fail-closed predicate for installed offline voice eligibility.
- Both the setup dialog's Arabic/English availability report and actual speech selection now use the same predicate.
- Eligibility requires an exact language match (case-insensitive), no network requirement, and absence of Android's `notInstalled` feature marker.
- Added JVM regression cases for valid local voices, language mismatch, network-required voices, missing-install marker, case variation, and blank requested language.

## Verification
- R18 exact-head run [50714762779](https://github.com/clawahmed-web/abshdy/actions/runs/50714762779): Node/policy/backup/package and Android build/JVM/unit checks passed; strict-offline UI smoke passed. Unified UI smoke failed because Android reported `Pixel Launcher isn't responding`, then the smoke could not find the Chat node. Failure evidence artifact: [17402397146](https://github.com/clawahmed-web/abshdy/actions/runs/50714762779/artifacts/17402397146).
- The failed unified smoke job was explicitly rerun; its retry result is pending.
- R19 changes require new exact-head CI. No R19 test pass is claimed yet.

## Limits and safety
- Device voice enumeration is not an acoustic quality test. No microphone, physical ARM64, or live SAF provider test is claimed.
- Speech remains explicitly user-triggered and on-device only; no remote recognition or TTS fallback was added.
- Banking, wallet and payment apps remain excluded from automated interaction; unknown apps remain fail-closed.
- Candidate branch only; no develop/main modification or PR merge.

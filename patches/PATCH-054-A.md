# Inserted PATCH-054-A — fix permanent preview asset packaging

## Implemented

- Fixed the release workflow to merge the APK and full-source artifacts into one staging directory, then rename Gradle's `app-debug.apk` to the stable asset name used by the download URL.
- Added workflow regression assertions so the artifact merge and rename are checked in the Node suite.

## Verification

- Full Node suite passed 141/141 on Node 24.22.3. Tests assert the artifact merge and APK rename. `node --check web/app.js` and CRLF-aware `git diff --check` passed.
- Original PATCH-054 run [47574526994](https://github.com/clawahmed-web/abshdy/actions/runs/47574526994) passed Node, backup, and Android checks but revealed the artifact path/name mismatch; no release was made from that run.
- Corrected CI [run 47575057102](https://github.com/clawahmed-web/abshdy/actions/runs/47575057102) passed Node tests, backup verification, Android unit tests/build, APK no-Internet-permission check, and release publication.
- Permanent latest release [preview-d0d979891abd](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d0d979891abd) contains `Abshdy-Android-preview.apk` (49,871,345 bytes), `Abshdy-V120-source.zip` (363,428 bytes), and `SHA256SUMS.txt` (212 bytes). Stable links are in the project README.

## Next

- Re-run the checks and verify the latest-release APK, source ZIP, and checksum assets before continuing original PATCH-055.

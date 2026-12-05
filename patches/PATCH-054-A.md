# Inserted PATCH-054-A — fix permanent preview asset packaging

## Implemented

- Fixed the release workflow to merge the APK and full-source artifacts into one staging directory, then rename Gradle's `app-debug.apk` to the stable asset name used by the download URL.
- Added workflow regression assertions so the artifact merge and rename are checked in the Node suite.

## Verification

- Original PATCH-054's Node tests, backup verification, Android unit tests, APK build, and no-Internet-permission check all passed in [run 47574526994](https://github.com/clawahmed-web/abshdy/actions/runs/47574526994).
- The permanent release job in that run exposed that artifacts extract into named folders and the APK filename remains `app-debug.apk`; no release was published. This inserted patch addresses that path/name mismatch.
- Full Node suite passed 141/141 on Node 24.22.3. This includes assertions for artifact merging and the APK rename; `node --check web/app.js` and CRLF-aware `git diff --check` passed.
- GitHub Actions rerun, Android build, and permanent release publication are pending this commit.

## Next

- Re-run the checks and verify the latest-release APK, source ZIP, and checksum assets before continuing original PATCH-055.

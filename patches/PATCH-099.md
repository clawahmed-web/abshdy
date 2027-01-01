# PATCH-099 — offline/online transition and service-grant regression coverage

## Changes
- Extend the Android network-mode policy with a pure transition result for the master online/offline gate and its two independent direct-service grants.
- An Offline transition clears both direct-web and peer-bridge grants. Re-enabling the master Online mode does not silently restore either grant.
- Keep the no-INTERNET build fail-closed even when callers request Online and pass both service grants.
- Wire the actual Offline button in `LocalChatActivity` through the same transition policy before persisting the cleared grants; existing in-flight Wikipedia cancellation and peer disconnect behavior remains.
- Expand `NetworkModePolicyTest` from three to six JVM tests, covering transition reset, independent grants, unavailable build and labels.

## Verification
- Android unit tests are configured in `.github/workflows/preview.yml` for both `:app:testDebugUnitTest` and `:app:testConnectedUnitTest`.
- Exact-head GitHub Actions is required. No local Gradle execution, emulator, physical phone, or network-provider call is claimed.

## Limitations
- The Online master gate does not itself grant any provider permission. Wikipedia and peer bridge remain separate opt-ins and per-request confirmation.
- Offline mode is an application-level gate in the unified APK, which still declares INTERNET; the strict no-INTERNET debug variant remains a CI regression build.
- No Android manifest permission, package ID, model, or inference endpoint changed.

## Next
- PATCH-100: accessibility and small-screen QA for the Android connection-mode controls and bilingual status.

## Commit trail
- Policy: `2baf1998caa8e75094f7911ccfa330976bd98b5f`.
- Six-test suite: `41e9342313f3fde61b88030677f289988b674b87`.
- Actual Android Offline action wiring: `44ee456066d7cdd0546b62ad09ae81883d874b18`.
- Patch index, changelog, project status and this note are tracked in subsequent branch commits.

# PATCH-068-R10 follow-up 5 — absolute app-private storage paths

Date: 2026-12-20

## Diagnosis

GitHub Actions run 50602027176 passed Node tests (269 passed, 2 skipped), Python compilation and smoke-policy tests, backup verification, Android builds, APK identity/permission checks, and model artifact checks. Both emulator variants failed before inference. The logs showed that the run-as shell started in /, so relative files/local-model.litertlm resolved to /files/local-model.litertlm and did not exist.

## Change

The emulator-only seed helper now uses explicit /data/user/0/com.abshdy.app/files/local-model.litertlm and /data/user/0/com.abshdy.app/shared_prefs/local_chat.xml paths for streaming, size/hash verification, and preference selection. Regression assertions require the absolute app-data target. No shared-storage permissions are changed; production SAF import and user consent remain unchanged.

## Verification

The existing CI result above verifies the previous candidate only. CI for this follow-up branch is pending. No inference, Arabic acceptance, physical handset, or live file-provider result is claimed.

## Resume

1. Check GitHub Actions for chatgpt/patch-068-r10-absolute-appdata.
2. Require both emulator jobs to verify exactly 2,659,057,664 bytes and SHA-256 f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e inside app-private storage.
3. Only then run the unchanged offline inference, cancellation/history checks, and four original Arabic acceptance assertions.
4. Do not merge or promote until the full gate passes.

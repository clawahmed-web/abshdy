## Follow-up: emulator staging failure and fix

Corrected R10 workflow [run 50475967234](https://github.com/clawahmed-web/abshdy/actions/runs/50475967234) passed Node tests, backup verification, Android JVM/build checks, both APK builds, separate 4B artifact size/hash checks, APK model checks, and offline-permission checks. Both emulator UI smoke jobs failed before inference at `run-as` while copying the staged model from `/data/local/tmp` into app-private storage. The model push itself completed; the failure is a test-fixture staging permission issue, not evidence that the model loaded or failed inference. The follow-up adds `chmod 644` to the shell-owned staged artifact before the app UID copies it. Submitted as draft [PR #8](https://github.com/clawahmed-web/abshdy/pull/8), based on the R10 candidate branch. Follow-up CI is pending. Do not claim Arabic quality, emulator inference, or handset acceptance until those gates actually complete.

# PATCH-068-R10 — Qwen3-4B Arabic-quality benchmark candidate

Status: candidate only; no model-quality or device-compatibility pass is claimed yet.

## Why R10 exists

R9's pinned Qwen3-1.7B INT4 model built successfully, but the actual emulator inference acceptance gate failed its four Arabic checks. The observed current-turn answers were incorrect for Egypt's capital, Arabic arithmetic, Japan's capital, and the Egyptian Arabic week-length question. The gate is intentionally retained; no expected answers or quality checks were weakened.

## Candidate implementation

- Pins the official LiteRT Community Qwen3-4B mixed-INT4 .litertlm artifact at revision 17e74750b75b955e7f7efadecb0f145d73015ff5 as a separate model file; it is not embedded in the APK.
- Independently verifies exact size 2,659,057,664 bytes and SHA-256 f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e. CI uploads it as a separate artifact and seeds it into app-private storage on a fresh emulator for real inference.
- Keeps inference on the app's existing local CPU backend; no hosted inference, model API, or new network permission is introduced by the model runtime.
- Retains the known 0.6B legacy identity and permits an explicit atomic upgrade to the bundled 1.7B fallback only when filename and exact byte count match. The 1.7B fallback is not pointlessly re-upgraded; the 4B candidate is imported separately through the existing user-selected SAF flow. Custom models remain untouched.
- Preserves conversation history and the existing verified-copy/replace tests.
- Keeps the Qwen3-1.7B fallback in the APK. The first attempt to embed 4B failed at Gradle compressDebugAssets with 'Required array size too large'; the 4B file is therefore kept outside the APK and tested/imported separately. The app's SAF import requires the exact model size plus 128 MiB, approximately 2.8 GB free storage.
- Updates the optional model guide with a warning that runtime memory and speed vary by phone. The larger model is text-only; image/OCR tasks still require a compatible vision model.

## Verification

First R10 attempt [run 50475401608](https://github.com/clawahmed-web/abshdy/actions/runs/50475401608): Node tests, backup verification, and the 4B download/hash check passed. APK build failed because Gradle's compressDebugAssets could not handle the >2 GB model asset ('Required array size too large'). The workflow was changed to retain the 1.7B APK fallback and test the pinned 4B model as a separate artifact seeded into app-private storage on a fresh emulator. The corrected R10 workflow is pending. Required gates are:
- Node tests and backup verification.
- Android JVM tests and both APK builds.
- Independent downloaded model size/hash verification and APK asset hash verification.
- Fresh-emulator offline inference, cancellation/recovery, history persistence, and all four unchanged Arabic acceptance prompts.

The upstream model card reports device-dependent memory/performance and does not establish compatibility with the owner's handset. A successful emulator run will still not prove physical-phone RAM, thermal, battery, acoustic TTS, or microphone quality. No APK is to be promoted or released until the complete gate passes.

## Next

Inspect R10 workflow results. If the APK cannot package/install, or the 6 GiB emulator cannot load the model, keep R9 and custom-model import available and test a non-bundled optional model path rather than reducing the Arabic quality gate. If inference runs but Arabic answers remain incorrect, benchmark a different supported multilingual model; do not change the expected answers to fit the model.


## Follow-up 2 — app-UID streaming seed

The previous follow-up's `chmod 644` on the file in `/data/local/tmp` did not solve the copy failure: the app UID still could not reliably traverse the shared staging directory. The emulator job log confirms the failing command was the app-UID `cp /data/local/tmp/...` operation; both emulator jobs stopped before inference. Replaced shared-directory staging with `adb exec-in run-as com.abshdy.app`, streaming the verified 2.66 GB model directly to `files/local-model.litertlm` under the app UID. The remote file is checked for exact byte count and SHA-256 before the model preference is written. This avoids changing shared-directory permissions and removes the intermediate world-readable file. Added a regression guard asserting the smoke script uses app-UID stdin streaming, performs remote hash verification, and does not use chmod or adb push.

Candidate branch: `chatgpt/patch-068-r10-exec-in-seed`. Code commit: `767977f806b38d42d0d9288abef5038c1507d504`; test commit: `71a953e658b9e13ddd9970609065f64a817e7749`. CI for this follow-up has not yet completed. The prior run [50499023467](https://github.com/clawahmed-web/abshdy/actions/runs/50499023467) passed Node, backup, Android JVM/build, model size/hash, APK and permission checks; both emulator smoke jobs failed at the staging copy before inference. No inference or Arabic-quality result is claimed.

Next: wait for the new branch CI; if app-UID stream succeeds, continue unchanged offline inference, cancellation/history and four Arabic assertions. If it fails, use the captured run-as stderr and app-private file verification to isolate the next boundary. Keep R10 unpromoted until all quality gates pass.


## Follow-up 3 — CI regression and seed diagnostics (2026-12-20)

The first app-UID streaming run [50536017059](https://github.com/clawahmed-web/abshdy/actions/runs/50536017059) completed Android compilation, APK identity/permission checks, model download/hash checks, and the full Node suite (269 passed, 2 skipped). It exposed two independent issues: the Python source-guard test incorrectly rejected the word `chmod` inside an explanatory comment, and both emulator jobs failed during app-private post-write verification. The workflow therefore did not reach model inference or Arabic acceptance.

Follow-up changes narrow the guard to reject actual chmod/push command invocations, not explanatory prose, and make the app-private verification print the measured byte count and SHA-256 plus captured stderr on failure. The preference is written only after both exact checks pass. New CI is required; no successful seed, inference, Arabic quality, or handset result is claimed.

Next: inspect the new Python guard result, then use the surfaced byte/hash/stderr diagnostics to correct the app-private write/verification boundary. Preserve the four Arabic assertions unchanged.


## R10 follow-up 4 — repair Python verifier syntax (2026-12-20)

The latest push workflow [50570566215](https://github.com/clawahmed-web/abshdy/actions/runs/50570566215) exposed a Python SyntaxError in the newly added app-private verifier before the Python policy tests could run. Node tests passed (269 passed, 2 skipped), and Android APK builds, identity, permission, and model artifact checks passed. Both emulator jobs also failed; no model inference or Arabic acceptance was reached. Rewrote the verifier as one explicit shell script passed to adb shell run-as ... sh -c, with byte count and SHA-256 diagnostics before the preference write. Added a regression assertion for the verifier invocation. New CI is required; the app-private seed and runtime remain unverified. No physical handset or live file-provider test is claimed.

Next: verify Python compilation and policy tests on the new HEAD, then inspect emulator seed output. Preserve the pinned model checksum and all four Arabic acceptance assertions unchanged.

# PATCH-068-R10 — Qwen3-4B Arabic-quality benchmark candidate

Status: candidate only; no model-quality or device-compatibility pass is claimed yet.

## Why R10 exists

R9's pinned Qwen3-1.7B INT4 model built successfully, but the actual emulator inference acceptance gate failed its four Arabic checks. The observed current-turn answers were incorrect for Egypt's capital, Arabic arithmetic, Japan's capital, and the Egyptian Arabic week-length question. The gate is intentionally retained; no expected answers or quality checks were weakened.

## Candidate implementation

- Pins the official LiteRT Community Qwen3-4B mixed-INT4 .litertlm artifact at revision 17e74750b75b955e7f7efadecb0f145d73015ff5.
- Independently verifies exact size 2,659,057,664 bytes and SHA-256 f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e before building.
- Keeps inference on the app's existing local CPU backend; no hosted inference, model API, or new network permission is introduced by the model runtime.
- Retains the known 0.6B and 1.7B model identities and permits an explicit atomic upgrade only when both filename and exact byte count match a recognized earlier model. Custom models remain untouched.
- Preserves conversation history and the existing verified-copy/replace tests.
- Raises the setup free-space requirement to the exact model size plus 128 MiB and updates the UI warning to approximately 2.8 GB.
- Updates the optional model guide with a warning that runtime memory and speed vary by phone. The larger model is text-only; image/OCR tasks still require a compatible vision model.

## Verification

Pending the R10 candidate workflow. Required gates are:
- Node tests and backup verification.
- Android JVM tests and both APK builds.
- Independent downloaded model size/hash verification and APK asset hash verification.
- Fresh-emulator offline inference, cancellation/recovery, history persistence, and all four unchanged Arabic acceptance prompts.

The upstream model card reports device-dependent memory/performance and does not establish compatibility with the owner's handset. A successful emulator run will still not prove physical-phone RAM, thermal, battery, acoustic TTS, or microphone quality. No APK is to be promoted or released until the complete gate passes.

## Next

Inspect R10 workflow results. If the APK cannot package/install, or the 6 GiB emulator cannot load the model, keep R9 and custom-model import available and test a non-bundled optional model path rather than reducing the Arabic quality gate. If inference runs but Arabic answers remain incorrect, benchmark a different supported multilingual model; do not change the expected answers to fit the model.

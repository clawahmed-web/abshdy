# PATCH-068-R14 — Safer local model import

## Changes
- Added a bilingual confirmation step before opening Android's document picker.
- Explained the accepted `.litertlm` extension, 4 GiB maximum, 128 MiB free-space reserve, private app storage, and replacement behavior.
- Kept the existing model in place until the complete temporary copy passes size checks and is atomically moved into place.
- Calculated SHA-256 while streaming the import and displayed a short fingerprint with the imported file size.
- Kept import local; no network upload or remote model provider was introduced.

## Verification
- Commit `c444debca47c887a6de91a606da974ed550ec4b2`.
- GitHub Actions [run 50603380760](https://github.com/clawahmed-web/abshdy/actions/runs/50603380760): **success**.
- Node tests, Android preview build and unit tests, plus strict-offline and unified emulator UI smoke jobs all passed.
- Emulator coverage does not prove successful import of a large user-selected model on a physical handset. Physical-device import and real-model compatibility remain open.

## Scope
Changes remain on `chatgpt/patch-068-r12-emulator-install-gate`; `develop` and `main` were not modified.

# Inserted PATCH-065-O — offline TripoSR readiness and setup for Windows

- Windows setup caches the DINO encoder configuration for offline TripoSR. Reconstruction and readiness share the same cache. A new optional CPU surface extractor uses a prebuilt wheel, and the setup uses compatible Python packages.
- Fixed Windows setup checks for separate source and model folders, outside the repository. Added a local smoke command that reconstructs an image and checks geometry, editing, and the available print path.

## Verification

- The Windows-focused suite passed 23/23, including the local readiness endpoint and a missing/present DINO configuration fixture. The setup parser, three path-guard cases, and relevant JavaScript and Python syntax checks passed.
- [CI 47629336216](https://github.com/clawahmed-web/abshdy/actions/runs/47629336216) passed on attempt 2 after Maven Central returned HTTP 429 to the APK build in attempt 1. [OCR 47629336293](https://github.com/clawahmed-web/abshdy/actions/runs/47629336293) passed.
- [Preview preview-3b562fa5ae58](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3b562fa5ae58) includes [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-3b562fa5ae58/SHA256SUMS.txt).

## Remaining

The Windows verification environment is still downloading the checkpoint and dependencies. Device performance, the Android 3D experience, slicer compatibility, and printing remain unverified. PATCH-065-P will retain the model's generated colors as editable surface colors.

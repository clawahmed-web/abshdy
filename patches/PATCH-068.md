# PATCH-068 — check model download size and free space

Windows TripoSR setup reports the official checkpoint size and checks free space before downloading model files. It pins the tested model revision, reuses matching SHA-256 files, and checks space again immediately before the transfer.

The pinned [official TripoSR checkpoint](https://huggingface.co/stabilityai/TripoSR/blob/c1cf7716aed5aa6c1c5e174657791ef0e1327bde/model.ckpt) and config total 1,677,247,729 bytes. The check adds 64 MiB for transfer files. Existing mismatched files produce an error with a suggestion to choose a separate model folder.

## Verification

- 15/15 focused 3D UI tests, Windows disk and checksum fixtures, and PowerShell syntax checks passed. On the Windows verification host, the downloaded official assets matched the manifest and the plan reported zero bytes to download.
- [CI 47653223561](https://github.com/clawahmed-web/abshdy/actions/runs/47653223561), [OCR 47653223646](https://github.com/clawahmed-web/abshdy/actions/runs/47653223646), and [Preview preview-d8215f12d8dd](https://github.com/clawahmed-web/abshdy/releases/tag/preview-d8215f12d8dd) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-d8215f12d8dd/SHA256SUMS.txt).

## Remaining

The check covers required TripoSR model assets and a 64 MiB transfer allowance. Other dependencies and optional model downloads have their own space requirements. Next: PATCH-069.

# PATCH-022-A — Photo-to-2.5D relief and STL preview

Date: 2026-12-05  
State: Implemented, CI-verified, and fast-forwarded to develop; private deployment succeeded; owner visual review pending sign-in.

## Delivered

- Added a static browser-based 3D print preview for JPEG, PNG, and WebP images up to 8 MiB and 12 MP.
- Image brightness is sampled into a closed, flat-backed relief mesh. The preview exposes physical width and height, base thickness, relief height, contrast, and invert controls.
- Added binary STL export using millimeter dimensions and validation for finite vertices, closed edges, consistent winding, positive signed volume, and facet normals.
- Image processing runs in the browser. The static hosted page does not run AI inference or upload the chosen image to hosted storage.
- Deployed the owner-only page at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site). Deployment status is succeeded. The owner must sign in before live visual interaction can be reviewed.

## Verification

- Focused photo-relief tests: 4/4 passed.
- Code and documentation were fast-forwarded to `develop` at documentation checkpoint `0edaf1a7794365f8f5addb6da134a4466f3ab85a`; `main` remains unchanged.
- GitHub Actions [run 47474321665](https://github.com/clawahmed-web/abshdy/actions/runs/47474321665) passed 43/43 Node tests, JavaScript syntax checks, backup restore (6 files / 11,774 bytes), Android unit tests, debug APK build, and the no-Internet-permission check.
- Latest develop Actions [run 47477961739](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739) also passed the 43/43 Node suite and Android build/permission checks. Artifact [15914526988](https://github.com/clawahmed-web/abshdy/actions/runs/47477961739/artifacts/15914526988) is a ZIP containing the separate local-chat APK, expires 2026-12-12, and has ZIP SHA-256 `dc77404fec99d7f90111e39282091ba9b7f2502bb7921e0c000c374643be51f0`. The APK does not include the web 3D preview.

## Limits and next work

- This creates a 2.5D brightness relief, not a complete 360-degree AI reconstruction of an object from one photo. It does not include advanced sculpting or a true inferred backside.
- Mesh validation is code-tested only; no external slicer, physical printer, or finished part has been verified.
- The live page currently presents an owner sign-in gate in the test browser. Owner review remains pending.
- Continue the original patch sequence, then implement full local photo-to-object reconstruction, more direct mesh editing, and Android/Lenovo model benchmarks. No compatible model inference on the owner's HONOR 400 Pro or Lenovo Legion has been verified by this patch.
- This inserted work leaves the original 120 item numbering and scope unchanged; it does not mark the next original patch complete.


# PATCH-022-C — solid preview and larger 3D photo upload

Date: 2026-12-05
State: The private preview update is deployed; live owner interaction remains to be checked.

## Delivered

- Replaced the private browser preview's edge-only wireframe with filled, shaded triangle faces. This removes the tangled-line display reported by the owner.
- Raised this 3D preview's file limit from 8 MiB to 20 MiB. The chat and OCR routes remain capped at 8 MiB; the 12-megapixel image bound remains in effect.
- The preview continues to process image pixels in the browser. It does not upload images to the Site.
- Site source commit SHA: a80fcfdf49161380c702aff4737bcbce638a58bb. Private deployment succeeded at [Abshdy Photo Relief Preview](https://abshdy-photo-relief-preview.iridescentapple5.chatgpt.site); its owner-only access policy was verified before deployment.

## Verification

- node --check passed for dist/app.js; git diff --check passed.
- Mocked browser smoke check accepted exactly 20 MiB, rejected 20 MiB plus one byte before decoding, and observed 12,540 filled face draws.
- No live browser interaction, real photo, slicer, or physical print has been checked yet.

## Limits and next work

- This separate hosted preview still makes a brightness-based 2.5D relief. It is not the full local TripoSR reconstruction, a complete inferred backside, or verified print geometry.
- Continue with original PATCH-022. This inserted repair does not change or mark any original V120 item complete.

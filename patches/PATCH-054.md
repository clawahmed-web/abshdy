# Original PATCH-054 — direct viewport rotation and preview zoom

## Implemented

- The 3D preview rotates with mouse or one-finger drag. Two-finger pinch and mouse wheel zoom the preview; an accessible range control sets 50–200% zoom.
- Keyboard users can focus the canvas, rotate with the arrow keys, zoom with `+`/`-`, and reset with `Home`. A reset button is available beside the zoom control.
- The preview zoom is applied consistently to rendering, surface picking, vertex picking, and brush editing. It is camera-only: it does not change mesh dimensions, the undo history, or OBJ/STL exports.
- Owner setup now states the 12-character password minimum beside the field and offers a show/hide control. The backend password requirement remains enabled.
- Successful `develop` builds now publish the Android APK, complete Web/Android source ZIP, and SHA-256 checksums as GitHub Release assets. The stable latest-release links do not use expiring Actions artifact downloads. The release job runs only after Node tests, backup verification, Android unit tests, APK build, and the APK no-Internet-permission check succeed.

## Verification

- Full Node suite passed 141/141 on Node 24.22.3, including a projection/picking test proving 150% preview zoom leaves mesh data and OBJ output unchanged.
- `node --check` passed for `server.mjs`, `web/app.js`, `web/mesh-editor.js`, and `web/mesh-viewer.js`; CRLF-aware `git diff --check` passed.
- GitHub Actions [run 47574526994](https://github.com/clawahmed-web/abshdy/actions/runs/47574526994) passed Node tests, backup verification, Android tests/build, and the no-Internet-permission check. The release job then failed because Actions unpacked the APK under an artifact folder as `app-debug.apk`; it published no release. Inserted PATCH-054-A corrects the path and filename before retrying.

## Still open

- Manual browser and HONOR 400 Pro touch/keyboard review is pending while the owner tests the current page. The automated tests do not simulate physical touch gestures.
- The Android APK remains a separate local-chat app; the Web 3D Studio is not yet packaged into Android.

## Next

- Continue original PATCH-055: verify OBJ export by importing it into an independent mesh viewer, including axis orientation and face indexes.

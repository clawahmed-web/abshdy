# PATCH-050 — media privacy and local inference security

## Implemented

- Removed the external-provider form and request handlers from the settings UI. The settings API rejects attempts to enable a paid/external provider.
- On startup, legacy settings with external inference enabled are disabled and the encrypted provider configuration is erased from `store.json`.
- A shared Ollama URL validator now protects the Node server, worker, and verification scripts; the legacy Python preview has the same rule and bypasses proxy settings. These paths accept only plain HTTP on literal loopback addresses `127.0.0.1` or `::1`; credentials, paths, queries, fragments, remote hosts, HTTPS, and redirects are rejected.
- Chat and streaming chat always use that local Ollama endpoint. Tests submit a private image and message with a remote Ollama URL configured and verify no external fetch, no persisted image bytes, and only attachment metadata retained.
- Request bodies remain capped at 28 MiB. At most two bodies can be read at once, each receive has a 30-second absolute timeout, and excess requests receive HTTP 429 with a closed connection.

## Verification

- Six focused Node tests and two Python unit tests passed for local-only URL validation, external-inference rejection, migration, body caps/timeouts, and redirect blocking.
- Full Node integration suite passed 134/134 on Node 24.22.3.
- `node --check` passed for the server, web app, test file, worker, shared URL module, and both Ollama verification scripts; CRLF-aware `git diff --check` passed.

## Remaining

- The wider media/security review remains partial. PATCH-030 F-1 (reverse-proxy owner setup), F-4 (library quota), and F-5 (plaintext data at rest) remain open. F-3 is mitigated by a two-reader cap and receive timeout, but the app still parses request bodies before route authentication.
- Chat/OCR/3D image decoding and pixel-bomb validation remain open; the current validation checks MIME, Base64, signatures, and byte/pixel limits only where each route already provides them.
- GitHub Actions [run 47552137629](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629) passed Node tests, backup verification, Android debug APK build, and the no-Internet-permission check. APK artifact [15945794421](https://github.com/clawahmed-web/abshdy/actions/runs/47552137629/artifacts/15945794421) expires 2026-12-12. OCR workflow [47552137613](https://github.com/clawahmed-web/abshdy/actions/runs/47552137613) succeeded. No browser review was performed because the owner is still testing the 3D page.

## Next

- Continue original PATCH-051: review and improve the core 3D primitive editing workflow.

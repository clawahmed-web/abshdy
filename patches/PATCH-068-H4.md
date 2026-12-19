# PATCH-068-H4 — selected-file tools UI (partial)

H4 wires the SAF file gateway into the Android Tools and Settings pages.

- Adds separate in-app grants for reading selected files, writing/exporting selected files, and deleting selected files. All are off until the owner enables them.
- Adds a system document picker for text-file reading. Only text MIME types are accepted for chat insertion; content is previewed locally, and only the first 1,500 characters can be inserted into the chat composer after review.
- Adds chat transcript export through Android's Create Document picker. The destination is chosen by the owner and export requires a separate confirmation.
- Adds selected-document deletion through the system picker and a second explicit permanent-delete confirmation.
- File gateway operations remain restricted to scoped SAF content URIs and the 10 MiB byte limit. No arbitrary filesystem scanning or whole-storage permission is added.

## Verification and limitations

- Source changes are committed on the draft PR branch; GitHub Actions workflow/status lookup returned no runs or status checks for the latest commit. CI is **not verified**.
- No local Gradle build or physical Android file-picker round trip was performed.
- Read preview currently supports text MIME types only; PDF/Office parsing, directory traversal, background indexing, file search, and generic document editing are not implemented.
- URI access is limited to the file the user selects and the Android provider grants. Providers may reject write/delete even when the app has a URI grant.
- No audit screen for file contents or paths is added; no file contents are logged.

## Next

H5: add provider-safe file metadata/error handling and an operation-only audit log, then run Android unit/build CI and verify read/export/delete against local device storage and a cloud-provider URI. Keep unknown apps fail-closed and do not enable app launching until the financial-app catalogue is reviewed.

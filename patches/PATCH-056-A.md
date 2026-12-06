# Inserted PATCH-056-A — local 3D readiness and image flow

## Implemented

- Added `GET /api/mesh/status` to check the configured TripoSR source and model files. The response contains only readiness and missing setting/file names; it never returns configured paths.
- Uploading a supported image now checks local TripoSR readiness. When the required files are present, the app starts full local reconstruction and appends the returned OBJ as an editable scene part. If setup is incomplete, it names the missing requirements and shows a local installation guide.
- Kept the brightness-based photo relief as a separate, explicitly selected 2.5D option. Image upload no longer creates or displays a relief automatically.
- Expanded the 3D Studio viewport and sized the canvas buffer from its rendered width and height so the larger viewport uses its available space.
- The chat now distinguishes a stopped Ollama server from a running server with no installed model. Sending stays disabled until a local model is selected; the UI shows `ollama pull qwen2.5:3b` and explains that chat setup is separate from 3D reconstruction.

## Verification

- `node --check` passed for `server.mjs`, `lib/local-triposr.mjs`, `web/app.js`, and both new test files.
- Readiness helper tests passed 2/2. Photo upload, opt-in relief, installation guide, viewport sizing, language-aware TripoSR status, and chat state UI tests passed 5/5.
- The local API integration test could not connect to the loopback server in this managed Windows session (`EACCES`). The first GitHub run confirmed the new API integration test passed, then exposed a legacy UI assertion whose source range extended into the new TripoSR handler. The assertion now stops at the next form handler; CI is rerunning.
- No local TripoSR model is configured, so no real image inference was run. Browser/device interaction and slicer review remain open.

## Next

- Continue with original PATCH-057: direct selection and transform controls for 3D objects, with visible feedback and undo-safe geometry changes. Keep model editing, cutting, and splitting into separately printable parts ahead of further chat work.

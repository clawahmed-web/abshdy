# Abshdy AI V120 — cumulative project

This repository continues the supplied V1 prototype. The original archive is kept byte-for-byte at backups/Abshdy_V1_prototype.zip. This is a staged V120 foundation; the full 120-item scope is tracked in patches/README.md and is **not** claimed complete.

## Run the web app

Requirements: Node.js 20 or later and a local Ollama installation for model responses. The server itself has no npm dependencies.

~~~sh
npm start
~~~

Open http://127.0.0.1:8787. On first use, create the owner account with a password of at least 12 characters. That setup route is limited to loopback connections.

Install a compatible local model separately, then select it in the app. Ollama inference is restricted to this device's loopback address (`127.0.0.1` or `::1`); remote model endpoints and redirects are rejected:

~~~sh
ollama pull qwen2.5:3b
~~~

## Set up local image-to-3D on Windows

From the project folder, run the setup command below if you want a CPU installation that skips compiling the surface extractor. The script asks before downloading the upstream source, checkpoint, and DINO configuration. The official checkpoint is about 1.68 GB. Setup checks the model drive before downloading and reuses existing files that match the official checksums. Close and reopen the PowerShell window after setup. Start the web app, open 3D Studio, and upload a clear photo of one object.

~~~powershell
.\scripts\setup-triposr.ps1 -InstallCpuPyTorch -UsePrebuiltSurface -PersistUserEnvironment
~~~

You can check the installed runtime using a local image. This runs TripoSR and reports the editable mesh dimensions, print closure, and whether the editor could test a split against a sample build volume.

~~~powershell
node .\scripts\verify-local-triposr.mjs .\object.png
~~~

One public TripoSR chair image was reconstructed on the Windows test host in 94.255 seconds using four CPU threads. Its editable colors and mesh geometry were checked. The result split into three closed pieces that were opened with an independent STL reader. See [the verification record](patches/PATCH-065-R.md) for the sample and remaining device and print checks.

## Android local preview

Every successful build from `develop` publishes the Android APK, full Web/Android source ZIP, and SHA-256 checksums to [the latest preview release](https://github.com/clawahmed-web/abshdy/releases/latest). Direct downloads: [Android APK](https://github.com/clawahmed-web/abshdy/releases/latest/download/Abshdy-Android-preview.apk) · [Full project source ZIP](https://github.com/clawahmed-web/abshdy/releases/latest/download/Abshdy-V120-source.zip) · [Checksums](https://github.com/clawahmed-web/abshdy/releases/latest/download/SHA256SUMS.txt).

Starting with G4, one unified Android preview APK (com.abshdy.app) contains the bundled Qwen3-0.6B INT4 text model and local inference. It declares INTERNET permission but starts with direct networking off on each activity creation. Home or Settings > Connection mode enables online tools, with separate service grants and confirmation of each lookup or peer task. Offline mode keeps the same chat and model; it is an app-level gate, not OS-level permission removal. The no-INTERNET debug build remains a CI regression artifact, not a second user download. Existing legacy Connected app data is not migrated automatically; preview update requires matching signatures. The browser-based 3D Studio is part of the Web app and is not yet inside the Android APK.

The complete source ZIP contains the Web app and Android project. Run the Web app on a computer with Node.js 20 or later using `npm start`, then open http://127.0.0.1:8787. It remains a local Node app and does not require a hosted inference service. Real model inference and image OCR on a physical phone have not yet been verified.

## Add an owner-controlled Ollama worker

1. Open Admin and create a one-time device invite on an owner-controlled server.
2. On the worker computer, install Node.js 20 and Ollama, pull the selected model, and keep Ollama bound to that worker's loopback address. Use only a private owner-controlled HTTPS server; do not use a hosted third-party service.
3. From the project folder, enroll the worker. The one-time invite is stored as a hashed value on the server; the device token is saved under the ignored local data directory.

~~~sh
npm run worker:enroll -- https://your-abshdy-host.example INVITE_TOKEN worker-name
~~~

Set OLLAMA_MODEL on the worker if you want a default model. Start the worker to receive owner-queued text tasks:

~~~sh
npm run worker
~~~

In Admin, choose **Choose a local device automatically** to route a text task to an online enrolled worker. If you name a model, it must appear in the worker's current installed model list. With an empty model field, automatic routing chooses an eligible installed model based on the worker's estimated memory budget. Update and restart older worker processes so they report their installed models. You can also continue selecting a device directly.

The worker processes text inference only. It does not execute code or run database commands. Enrollment credentials are schema-validated and written via an atomic same-directory replacement; on POSIX systems the file is restricted to mode 0600. The device bearer token remains plaintext in that local file, so protect the data directory and backups with account-level permissions. On Windows, ensure the directory ACL permits access only to the intended account; the POSIX mode-bit setting is not a substitute for Windows ACL management.

### Reverse-proxy HTTPS configuration

The app accepts `X-Forwarded-Proto: https` only when the TCP peer is explicitly trusted. Configure `ABSHDY_TRUST_PROXY=true` only when the reverse proxy connects over loopback to the app. If the proxy connects from another fixed address, set `ABSHDY_TRUST_PROXY` to a comma-separated allowlist of exact proxy peer IPs, for example `10.0.0.8,10.0.0.9`. Do not use broad or guessed addresses. The proxy must overwrite (not append to) `X-Forwarded-Proto` with the single external scheme value, and the app's backend port must not be publicly reachable around the proxy. Untrusted clients cannot make an HTTP connection count as HTTPS by sending that header themselves. Use a certificate trusted by worker machines; the self-signed certificates in automated tests are fixtures only. Worker enrollment and runtime API calls also refuse redirects, preventing invite/device credentials from following a downgrade or cross-origin redirect.


## Current functions

- Arabic and English interface; chat prompts request natural Egyptian Arabic where appropriate.
- Local Ollama chat, coding/DBA guidance, and image input for a compatible vision model.
- Browser 3D studio with editable mesh surfaces: add surface detail, raise/lower/smooth the shape, remove/extrude selected surface regions, add/remove/move/recolor parts, cut a closed part on an X/Y/Z plane into two independent pieces, import OBJ/GLB, and export OBJ+MTL for flat per-part colors or a closure-checked STL for the selected part. When local TripoSR files are ready, uploading a photo starts full local image-to-mesh reconstruction and adds the result as an editable scene part. The separate brightness-based 2.5D relief must be selected explicitly. Plane cuts support simple closed cross-sections; hollow or nested contours and complex face cases are rejected. STL has no color data, imported texture images are not exported, and slicer checks remain necessary before printing.
- Optional local OCR for an attached JPEG, PNG, or WebP image. Extracted text is placed in the prompt for review before sending and is not saved as an image. Install Tesseract with Arabic and English language data to use it.
- Streaming replies with stop and retry controls; cancelled turns can resume under the same conversation message without duplicating the user prompt.
- Owner login plus local member accounts with named sign-in, role-restricted administration, and isolated conversations/projects/rules. Server-side conversations and appearance settings remain local; the web client checks for updates every 15 seconds while the chat is visible.
- Project workspaces keep related chats together. New chats inherit the selected project, and relevant messages from earlier chats in that project can be added to the model context.
- If the model reports that a chat exceeded its context limit, the app shows the limit and offers to continue in a new chat. It copies up to the latest 16 messages and 12,000 characters, keeps the same project, and leaves the original chat unchanged.
- A shared library stores owner rules globally or for one project, plus files that can be downloaded later. Rules and files can be edited or removed; matching text or code excerpts from the 40 newest eligible files (up to 64 KB each) can be added to chat context. Each upload is limited to 8 MB.
- Hardware profile from CPU and RAM, plus NVIDIA VRAM when nvidia-smi is available. The model-size suggestion is advisory.
- 3D editor: build a multi-part scene, edit Box width/height/depth, Sphere diameters, and Cylinder diameter/height in millimeters, import OBJ/GLB, add/remove/move/recolor parts, refine mesh surfaces, sculpt by raising/lowering/smoothing, remove a selected triangle, split a closed part with a plane, and undo/redo edits. Save or open a local 3D project to keep parts, geometry, transforms, materials, and a bounded undo/redo history. Export OBJ+MTL with flat base color per part, or a checked closed-solid STL per selected part. Triangle removal can leave a hole; arbitrary boolean modeling, per-surface painting, texture editing/export, and automatic repair remain open.
- Optional Docker-based JavaScript/Python runner. It is disabled by default and only starts after explicit owner approval and local sandbox images are available.
- One-time device enrollment, HTTPS-only remote worker API, encrypted queued job payloads/results, and a Node.js Ollama worker.
- Native Android local chat with private conversation history, bounded recent context, model import, and local image/OCR preview; plus an installable web-app shell.

## Current limitations

- This is a local-first prototype, not a production hosted service. The server binds to loopback by default.
- GitHub Actions built a debug APK and verified that it has no Internet permission. Running a compatible text or vision model on a physical phone remains unverified.
- Image understanding requires a locally installed vision-capable model. Standalone OCR uses an optional local Tesseract installation; Tesseract is not installed in the current development environment, so real OCR quality and Arabic/English fixtures remain unverified.
- Full image-to-3D reconstruction uses a local TripoSR source, Python environment, and model files. The Windows setup script uses Python 3.10, 3.11, or 3.12, downloads official source/weights only after confirmation, and stores them outside the repository. GPU-enabled PyTorch remains the default; the explicit `-InstallCpuPyTorch` option installs official CPU-only PyTorch and TorchVision in the isolated environment if PyTorch cannot be imported, and may be much slower. The optional `-UsePrebuiltSurface` switch uses prebuilt CPU surface extraction on Windows without a C++ build. For native `torchmcubes`, Windows may need Visual Studio C++ Build Tools and CUDA Toolkit 12+ for GPU extraction. Setup caches the DINO image encoder configuration along with the official model files so reconstruction can run offline. Readiness checks the cached configuration, Python dependencies, and the TripoSR CLI. CUDA out-of-memory retries smaller extraction chunks before CPU fallback. Real inference on the owner's Lenovo, mesh quality, browser review of project save/load, arbitrary Boolean tools, semantic AI-mesh segmentation, per-surface painting, texture editing/export, hole repair, and slicer validation remain unverified.
- The Docker runner was not enabled or executed here because Docker is not installed. The runner supports JavaScript and Python only.
- The remote worker enrollment and job APIs are implemented, but a device-to-server integration test and a real multi-device model run remain to be verified.
- Conversation records are stored locally in data/store.json. Back this directory up securely. Device tokens and the encryption key are also local-only and must never be committed or included in release archives.
- External model services are unavailable in this local-only build. Chat, OCR, and image-to-3D inference use only locally installed software and model files.
- Password changes and local one-time recovery codes are implemented. Recovery needs a previously saved code; there is no email or hosted recovery service. Production recovery procedures and enterprise identity are not implemented; browser QA is pending.
- Sign-in blocks the source address after eight failed password attempts for ten minutes. The counter is held in process memory and resets when the server restarts.
- Library files are stored outside Git under the ignored data/library directory. Automatic file retrieval only scans common text and source-code types, the first 64 KB of each of the 40 newest eligible files, and adds up to four matching excerpts. Images can use the optional OCR action; PDFs and office documents remain downloadable but need later document extraction work.
- Earlier-chat retrieval is limited to the same project; chats without a project do not share conversation context with project chats. Only matching excerpts from up to five earlier messages are supplied to the model per request.
- Context-limit continuation depends on the model provider returning a recognizable limit error. It transfers only recent text; attached image bytes are not retained or copied, and older messages may be left out when the handoff reaches its bound.

## Project files

- server.mjs — Node.js API, local model adapter, persistence, authentication, job queue, and optional container runner.
- web/ — responsive website and installable shell.
- android/ — Android Studio WebView wrapper source.
- workers/ — one-time device enrollment and Ollama worker.
- test/ — built-in Node.js integration tests.
- scripts/restore-drill.mjs — isolated V1 backup restore verification.
- patches/README.md — 120 actual work items with honest status.
- patches/DETAILED_PLAN.md — detailed scope and acceptance checks for all 120 items.
- PROJECT_STATUS.md — verified current status and known limits.
- CHANGELOG.md — cumulative patch history.
- AGENTS.md — contribution and safe-sync instructions.

## Verify

~~~sh
npm test
npm run package
npm run verify:backup
node --check server.mjs
node --check web/app.js
node --check workers/enroll.mjs
node --check workers/ollama-worker.mjs
~~~

`npm run package` reruns the integration and syntax checks, rejects likely secrets and local runtime files, and writes a timestamped ZIP beside the project in `../deliverables/`. The ZIP contains the preserved V1 archive, a per-file SHA-256 manifest, and the check report; a `.sha256` sidecar covers the complete ZIP. Android builds, live model inference, and browser visual review are not covered by this packaging command.

`npm run verify:backup` restores the original V1 ZIP into a unique temporary folder, compares every restored file with its archive entry, and removes only that temporary folder. It rejects archive paths that escape the restore folder.

## Safe GitHub handoff

Use develop for incremental patches and merge reviewed V120 milestones to main. Before syncing, inspect the repository and both branches, preserve all remote files, and never force-push. Each patch must add a patches/PATCH-NNN.md note, update the checklist, changelog, and project status, pass the applicable tests, and be committed before the next patch. Push each successful commit once the authenticated GitHub integration can read the target repository.

Do not put .env, data/, local tokens, model files, API keys, passwords, APK outputs, or build caches in Git. See .gitignore.

## Required cross-agent handoff (owner directive, 2026-12-03)

GitHub develop is the single source of truth for ChatGPT and Codex. At the start and resumption of every session, fetch the latest remote head and read README.md, AGENTS.md, PROJECT_STATUS.md, CHANGELOG.md and the newest patch note. Review commits since the last checkpoint, reconcile local changes without destructive resets, and continue from the next unfinished patch. Recheck remote HEAD before every patch and push. Use non-forced fast-forward updates or a reviewed merge/PR when work overlaps; never overwrite another agent's work or reuse a patch number. On stopping for a limit or handoff, commit and push verified work and update exact test evidence, blockers and the next actionable patch. An instruction-only commit does not increment the completed patch count. Do not commit secrets, credentials or runtime conversation data.

### Owner priorities for V120

- 3D Studio: deliver full local image-to-mesh reconstruction and complete geometry editing: select parts, vertices, edges and faces; move, reshape, cut, add, color, and split a generated object into independent printable parts; undo/redo and save editable projects; import/export OBJ, GLB and checked STL where feasible. Camera changes must not alter exported geometry. Test desktop and Android/mobile use, then inspect each printable part in a slicer. Do not claim reconstruction or advanced editing is complete until tested.
- Continuous conversations: persist turns and in-progress state incrementally; synchronize sessions without duplication or loss; resume after restart, disconnect or context limits. Extend Patch 010 with linked conversation chains, rolling summaries, source references, project rules and explicit attachment handling. Preserve the original conversation and provide access to older context; do not claim unlimited context. Test reconnect, cancellation, concurrent sessions, authorization and isolation.
- Continue the 120-patch plan, add these acceptance criteria to relevant items, and retain Web + Android only and local/free-first operation. Do not add paid or remote inference or hosted storage.

This file is a persistent handoff, not a live messaging channel. A commit cannot wake a stopped Codex session; both agents must read the latest remote on resumption.


## Local Ollama smoke check

The web app can use Ollama running on the same computer. On the Lenovo Legion 5 profile reported by the owner (RTX 3060 with 4 GB VRAM, 16 GB RAM, 12th-gen i7), Qwen3 4B Q4 is an optional starting point: Ollama lists it at about 2.5 GB. This is a size-based suggestion, not a fit or speed guarantee; keep context modest if memory is tight. Model source: https://ollama.com/library/qwen3:4b.

After Ollama is running and the model is installed, run `npm run verify:ollama`. The check contacts only loopback on this PC, confirms a real chat reply using a fixed non-private prompt, and prints the model and elapsed time without saving the prompt or answer. It does not download a model. The Android app has its own local LiteRT-LM path and does not require this PC to stay on.

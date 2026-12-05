# PATCH-022-B — local single-image 3D reconstruction

Date: 2026-12-05
State: CI passed in [run 47486338453](https://github.com/clawahmed-web/abshdy/actions/runs/47486338453): 49/49 Node tests, backup restore, Android unit tests/build, and no-Internet-permission check. Real TripoSR inference, live browser review, phone inference and printing remain unverified.

## Delivered in this checkpoint

- Added an authenticated \`POST /api/mesh/reconstruct\` endpoint that applies the existing JPEG/PNG/WebP, canonical Base64, 8 MiB, and file-signature checks before any model process starts.
- Added an optional TripoSR adapter that requires the upstream source and model weights to already exist on the computer. It never downloads model files and starts child processes with Hugging Face offline flags. The submitted image is written to a private temporary folder and removed after the request.
- Added image-dimension preflight (12 MP maximum), one-generation-at-a-time protection, a bounded diagnostic output, a 20 minute process timeout, 24 MiB OBJ output limit, low-memory CUDA settings (chunk size 256 / marching-cubes resolution 128), and CPU retry after a CUDA out-of-memory failure.
- Added an OBJ parser that rejects malformed/non-finite/out-of-range geometry, limits vertices and triangles, triangulates polygon faces, and scales the longest side to 100 mm for the editor.
- Added browser controls to request local reconstruction and render filled triangle faces with WebGL depth buffering; a filled Canvas fallback is used when WebGL is unavailable. Rotation/scaling, OBJ export, and conditional STL export remain available. The preview no longer draws the object as crossing wireframe lines.
- No model weights are included in Git or the APK. The Python model process is local to the computer running Abshdy; Android still does not run this Python model.

## Local setup

1. Install the official [TripoSR source](https://github.com/VAST-AI-Research/TripoSR) and its Python dependencies on the Lenovo. The source and pretrained model are MIT-licensed upstream; obtain or prepare the model files separately.
2. Keep the source and model weights outside this repository. The model directory must contain \`config.yaml\` and \`model.ckpt\`.
3. Before starting Abshdy in PowerShell, set:
   \`\`\`powershell
   $env:ABSHDY_TRIPOSR_DIR = "C:\AI\TripoSR"
   $env:ABSHDY_TRIPOSR_MODEL_DIR = "C:\AI\models\TripoSR"
   $env:ABSHDY_PYTHON = "C:\AI\TripoSR\.venv\Scripts\python.exe"
   npm run start
   \`\`\`
4. Open the local Abshdy site, select one clear-background object photo, then choose “Reconstruct a full 3D object locally”. A complex background can reduce reconstruction quality because this offline route does not invoke TripoSR's optional background-removal download.
5. Inspect the mesh in the viewer. OBJ export remains available; STL appears only if topology and winding pass the local validator. Check the file in a slicer before printing.

## Verification limits

- The route, parser, triangle-buffer packing, and mesh guard passed the automated checks above. The owner has not yet visually checked the updated browser build. CI cannot prove TripoSR weights, CUDA fit, image quality, phone inference, or printer fit.
- Upstream documents about 6 GB VRAM for its default single-image settings. This adapter lowers extraction memory and retries on CPU, but the owner's RTX 3060 4 GB VRAM may still fall back to CPU or fail. Measure runtime and quality on the actual Lenovo before claiming compatibility.
- No real TripoSR image was processed in this checkpoint. No inference has been verified on the HONOR 400 Pro; no slicer or physical print has been tested.
- This produces a single-view reconstruction estimate, not a guaranteed accurate backside or dimensionally faithful scan. User edits and STL validation remain necessary.
- The existing PATCH-022-A relief page remains a separate browser-only 2.5D preview; it does not use this local AI endpoint.

## Sources

- [Official TripoSR repository and MIT license](https://github.com/VAST-AI-Research/TripoSR)
- [Official inference options](https://github.com/VAST-AI-Research/TripoSR/blob/main/run.py)

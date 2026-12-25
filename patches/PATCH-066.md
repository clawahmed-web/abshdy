# PATCH-066 — automatic text job routing across local workers

Admin can route a text task to an enrolled local worker automatically. Workers report their current local Ollama models and estimated memory budget. The scheduler uses fresh reports and compatible installed models, then prefers estimated memory fit and a shorter queue. Manual device selection is still available.

- The worker reads its local model list through [Ollama's tags endpoint](https://docs.ollama.com/api/tags) and sends a heartbeat every 20 seconds. Automatic routing ignores stale reports after 60 seconds. At equal memory fit, a running job counts as twice the load of one queued job.

## Verification

- 3/3 focused tests and syntax checks passed. The real worker program announced its inventory, claimed a routed task, and reported completion through the temporary loopback app with a simulated Ollama response.
- [CI 47651957722](https://github.com/clawahmed-web/abshdy/actions/runs/47651957722), [OCR 47651957747](https://github.com/clawahmed-web/abshdy/actions/runs/47651957747), and [Preview preview-33c52a1c29d3](https://github.com/clawahmed-web/abshdy/releases/tag/preview-33c52a1c29d3) passed.
- [Web source ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/Abshdy-V120-source.zip), [Android APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/Abshdy-Android-preview.apk), and [SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-33c52a1c29d3/SHA256SUMS.txt).

## Remaining

Real inference across separate enrolled computers and an actual LAN/TLS deployment remain to be verified. Memory fit is an estimate. Next: PATCH-067.

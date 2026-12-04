# Patch 015 — Local Ollama chat verification

Date: 2026-12-04  
State: Implemented; CI tests pending; real local-model run remains open.

## Delivered

- Added `npm run verify:ollama`, a dependency-free smoke check for the existing local Ollama chat adapter.
- The check accepts only a loopback Ollama URL, confirms a locally installed model, sends a fixed non-private prompt, and requires the test token in the actual response. It never saves or prints the response.
- It refuses non-loopback destinations, does not download models, and gives clear messages for missing Ollama or a missing model.
- Added mocked tests for success, missing model, and remote-target refusal.
- Documented Qwen3 4B Q4 (~2.5 GB) as an optional starting point for the owner's reported 4 GB GPU / 16 GB RAM laptop. This is not a performance guarantee.

## Verification

- GitHub Actions tests, syntax checks, and Android preview build: pending this commit.
- Real smoke run with Ollama and the chosen model on the Lenovo Legion: not run; no local Ollama process is available in this execution environment.
- No Ollama service, model weights, private prompt, or user chat data was added to Git.

## Next

Record CI evidence, then continue to Patch 016. Keep the real Ollama inference check open until it is run on the owner's laptop.

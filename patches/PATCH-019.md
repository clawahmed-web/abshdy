# Patch 019 — Provider streaming error handling

Date: 2026-12-04  
State: Implemented; CI pending. Tests use local mocks only.

## Delivered

- Ollama and OpenAI-compatible stream parsers now surface provider error records instead of treating them as successful empty replies.
- Provider error text is stripped of control characters and limited to 500 characters before it reaches the chat error event.
- Added regressions proving an error before any token does not save a blank assistant reply, and an error after a partial response saves that text as interrupted.
- Added an OpenAI-compatible event-stream error regression with an intercepted mock response. No provider network request is made.

## Verification

- Node tests, JavaScript syntax checks, backup restore, Android unit tests/build, and APK permission check: pending this commit.
- Live Ollama/provider behavior, physical-device inference, and browser visual review: not tested.

## Next

Continue original Patch 020 after CI passes.

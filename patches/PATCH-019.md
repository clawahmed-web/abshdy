# Patch 019 — Provider streaming error handling

Date: 2026-12-04  
State: Implemented and CI-verified. Tests use local mocks only.

## Delivered

- Ollama and OpenAI-compatible stream parsers now surface provider error records instead of treating them as successful empty replies.
- Provider error text is stripped of control characters and limited to 500 characters before it reaches the chat error event.
- Added regressions proving an error before any token does not save a blank assistant reply, and an error after a partial response saves that text as interrupted.
- Added an OpenAI-compatible event-stream error regression with an intercepted mock response. No provider network request is made.

## Verification

- GitHub Actions [run 47363213613, attempt 2](https://github.com/clawahmed-web/abshdy/actions/runs/47363213613) passed 37/37 Node tests, JavaScript syntax checks, the backup restore drill (6 files / 11,774 bytes), Android unit tests, debug APK build, and the no-Internet-permission check. The first Android attempt was rate-limited by Maven Central (HTTP 429); the retry passed.
- APK preview artifact [15879248148](https://github.com/clawahmed-web/abshdy/actions/runs/47363213613/artifacts/15879248148) expires 2026-12-11. The artifact ZIP SHA-256 is `d5f3a790294147c9bb1f5fc93ba7002aef105b3f95caed2bad93abb8ef056a45`.
- Live Ollama/provider behavior, HONOR 400 Pro inference, and browser visual review: not tested.

## Next

Continue original Patch 020.

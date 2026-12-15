# Inserted PATCH-068-D6 — responsive browser QA and UI fixes

D6 fixes initial session interaction gate, stale model selection and Send availability after server loss, tablet account access, narrow Home layout, and service-worker cache scope/fallback. Adds actual Chromium QA workflow with real loopback Abshdy server and deterministic mock Ollama, temporary account/data, desktop/tablet/phone screenshots, auth, Home preferences, navigation, fixture Send, model disconnect and logout checks. No actual inference, Android device or external integration tested by this workflow. D6 candidate browser [49595176690](https://github.com/clawahmed-web/abshdy/actions/runs/49595176690) passed real Chromium UI with loopback fixture, and [49595176750](https://github.com/clawahmed-web/abshdy/actions/runs/49595176750) passed Node, Android, bundled model integrity and no-INTERNET checks. Candidate release skipped by design. Physical Android inference and external integrations remain untested.

## Verification
Prepared browser test and CI workflow; results and screenshot artifact pending. D5 is on develop with candidate CI evidence. D6 candidate should pass browser and regression checks before promotion. Next G1 secure pairing, transport and explicit consent. Offline Android remains unchanged.

First candidate browser installation failed because Playwright 1.51.1 does not support ubuntu26.04-x64; pin runner to ubuntu-24.04. Node test 244 expected the pre-D6 Send guard; update the source assertion to require both online state and selected model. Re-run both workflows; no actual browser success claimed yet.

Regression run 49591550444 passed Node and Android. Browser run 49591470830 reached the real page, then failed in Playwright waitForFunction due to the app's strict CSP. Replace eval-based polling with locator waits; retain CSP unchanged. Recheck on updated candidate.

## Final candidate verification
D6 candidate browser [49595176690](https://github.com/clawahmed-web/abshdy/actions/runs/49595176690) passed real Chromium UI with loopback fixture, and [49595176750](https://github.com/clawahmed-web/abshdy/actions/runs/49595176750) passed Node, Android, bundled model integrity and no-INTERNET checks. Candidate release skipped by design. Physical Android inference and external integrations remain untested.

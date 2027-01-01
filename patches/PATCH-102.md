# PATCH-102 — browser focus and narrow viewport smoke checks

## Changes
- Extend the existing pinned Playwright/Chromium CI smoke suite with a keyboard Tab focus visibility assertion.
- Add a 280px narrow-phone viewport to the existing horizontal-overflow and screenshot sweep.
- Reuse the existing loopback-only fixture and browser QA workflow; no external model service is contacted.

## Verification
- Exact-head Chromium browser QA CI pending.
- Screenshot evidence is produced by CI; no local visual review is claimed.

## Next
- PATCH-103: inspect the browser QA evidence artifact and add a regression for any issue found, rather than assuming visual correctness from source tests.

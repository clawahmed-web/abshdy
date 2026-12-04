# Patch 020 — Same-owner conversation sync

Date: 2026-12-04  
State: Implemented and CI-verified. The browser behavior is not visually verified.

## Delivered

- The conversation poll now allows only one refresh at a time and ignores an update whose ISO timestamp is equal to or older than the currently displayed conversation.
- Passive refresh keeps the reader's scroll position when they are viewing earlier messages, while continuing to follow new messages when already near the bottom. The prompt draft is untouched.
- Added an integration test where the second authenticated owner session creates a turn and the first session reads the same user and assistant messages from that conversation.
- The app still requires its local server for shared web-session sync; the native Android local chat remains independent.

## Verification

- GitHub Actions [run 47408222159](https://github.com/clawahmed-web/abshdy/actions/runs/47408222159) passed 38/38 Node tests, JavaScript syntax checks, the backup restore drill (6 files / 11,774 bytes), Android unit tests, debug APK build, and the no-Internet-permission check.
- APK preview artifact [15880616276](https://github.com/clawahmed-web/abshdy/actions/runs/47408222159/artifacts/15880616276) expires 2026-12-11. Artifact ZIP SHA-256: `0035de2a6fba9ac5441a024bf65fe7182a48af9a36afdc9a6af435b69da762dc`.
- Browser scroll behavior and physical-device behavior: not verified.

## Next

Continue original Patch 021.

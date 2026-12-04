# Patch 020 — Same-owner conversation sync

Date: 2026-12-04  
State: Implemented; CI pending. The browser behavior is not visually verified.

## Delivered

- The conversation poll now allows only one refresh at a time and ignores an update whose ISO timestamp is equal to or older than the currently displayed conversation.
- Passive refresh keeps the reader's scroll position when they are viewing earlier messages, while continuing to follow new messages when already near the bottom. The prompt draft is untouched.
- Added an integration test where the second authenticated owner session creates a turn and the first session reads the same user and assistant messages from that conversation.
- The app still requires its local server for shared web-session sync; the native Android local chat remains independent.

## Verification

- Node tests, JavaScript syntax checks, backup restore, Android unit tests/build, and APK permission check: pending this commit.
- Browser scroll behavior and physical-device behavior: not verified.

## Next

Continue original Patch 021 after CI passes.

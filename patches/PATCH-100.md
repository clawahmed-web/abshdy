# PATCH-100 — accessible bilingual network-mode status

## Changes
- Add a shared, pure UI-copy policy for the Android master network mode.
- Shorten the network-mode dialog explanation so it is easier to scan on small screens while retaining the key distinction: chat and the local model remain on-device in both modes; direct services still require separate opt-in.
- Add an explicit screen-reader content description to the dashboard network status, distinguishing unavailable, offline, and online-tools-available states in Arabic and English.
- Reuse centralized bilingual status strings after Offline and Online selections.
- Add two JVM tests for concise bilingual dialog copy and all three accessibility descriptions.

## Verification
- Exact-head Android CI is required for this patch. No emulator, TalkBack session, small-screen physical device, or manual visual QA is claimed.
- The dialog continues to use Android AlertDialog's scrollable message presentation; no custom layout or device-specific sizing assumption was introduced.

## Limitations
- Automated string/policy tests do not replace TalkBack, font-scaling, RTL, or narrow-screen visual review.
- Online availability does not grant Wikipedia or peer access; each service remains independently opt-in and per-request confirmation remains unchanged.

## Next
- PATCH-101: add reproducible browser smoke coverage for the responsive web shell, beginning with navigation and chat entry.

## Commit trail
- UI copy policy: `6aec9ab4c92e7b197778fde3f2261901202a06bd`.
- Activity accessibility wiring: `e572b86a01201f56be739047fe2c6ae4efa27347`.
- Policy tests: `e8769db905df99b16457f33cca01660cc03dd742`.

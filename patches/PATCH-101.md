# PATCH-101 — responsive shell and accessibility contracts

## Changes
- Add Node regression contracts for the web shell's device-width viewport and semantic landmarks.
- Guard the existing tablet, phone and narrow-phone CSS breakpoints.
- Verify keyboard-visible focus styling and reduced-motion handling.
- Verify dialog and live-status accessibility semantics.

## Verification
- These are source-level regression contracts; they do not emulate a browser or prove pixel-level rendering.
- Exact-head Node CI is pending.
- Manual browser visual QA, TalkBack, device font scaling and physical RTL/narrow-screen review remain open.

## Next
- PATCH-102: add a browser-driven smoke suite only after selecting and pinning a supported browser runner and confirming CI availability.

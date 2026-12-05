# Inserted PATCH-055-A — passwordless owner setup form (2026-12-06)

## Implemented

- Removed the browser's static `required` and 12-character checks from the owner password input. The sign-in screen applies those checks only after the app identifies an existing account; first-owner setup hides the field and sends no password.
- Kept the PATCH-054-B server behavior: omitted setup passwords are replaced with a random credential stored only as a hash. The local-only, single-use setup still provides a one-time recovery code for setting a password later.
- Existing clients may still create an owner with a valid 12-character password. The server continues to reject a short password if an older client submits one explicitly.

## Verification

- Added static UI assertions that the HTML input has no browser-native password requirement, sign-in mode applies the 12-character requirement, and setup omits the password from its request.
- Focused UI and owner-setup tests passed 3/3; full Node suite passed 143/143. `node --check server.mjs`, `node --check web/app.js`, and CRLF-aware `git diff --check` passed.
- GitHub Actions and release checks have not yet run for this follow-up. Manual browser review remains open.

## Next

- Resume original PATCH-056.

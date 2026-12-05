# Inserted PATCH-054-B — temporary passwordless owner setup

## Implemented

- The first owner can now be created without entering a password. This setup endpoint remains loopback-only and can succeed only once; creating the owner does not disable normal sign-in or password checks.
- When no setup password is supplied, the server generates and hashes a random private credential. It does not return or store that credential in plain text. The session created by setup lets the owner continue using the local app.
- The setup screen explains that password entry is temporarily disabled. After creation, the app shows the one-time recovery code and explains that it can be used to set a password before signing in again later.
- Supplying a password directly to the setup API remains compatible with the earlier flow; a supplied password shorter than 12 characters is still rejected.

## Verification

- Added an integration test that creates an owner without a password, confirms a blank password cannot log in, verifies the recovery code is not stored in plaintext, uses that code to set a password, and confirms the one-time setup cannot be repeated.
- Full Node suite passed 142/142. Focused passwordless-owner integration test passed 1/1. `node --check server.mjs`, `node --check web/app.js`, and CRLF-aware `git diff --check` passed.
- GitHub Actions and the permanent release build are pending publication of this commit. No browser refresh was performed while the owner was testing the local 3D page.

## Still open

- Keep the recovery code somewhere private. It is shown only once and is needed to set a password if the owner signs out before setting one.
- Remote CI and release packaging have not yet run for this insertion.

## Next

- Resume original PATCH-055 after CI and release verification.

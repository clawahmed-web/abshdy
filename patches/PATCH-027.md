# Original PATCH-027 — password change and recovery

Date: 2026-12-05  
State: Implemented and CI verified; browser review pending.

## Delivered

- Added authenticated password change with current-password verification, a minimum 12-character replacement, a freshly rotated recovery code, and revocation of every old user session. The current browser receives a new session cookie.
- Added one-time 256-bit local recovery codes for newly created owners and members. Only SHA-256 hashes are stored. Existing users can create or rotate their code after verifying their password; owners can issue a replacement code for a member.
- Added unauthenticated recovery by username, recovery code, and new password. Responses use the same status and generic message for unknown usernames and invalid codes. Successful recovery rotates the code and revokes all sessions for that account.
- Added Arabic/English forms and one-time code display/copy UI. No email, paid service, or hosted identity system is used.

## Verification

- Full Node suite passed 61/61, including valid/invalid recovery, generic unknown-account responses, stored-hash-only checks, password changes, session revocation, and member code rotation.
- Syntax checks, whitespace check, and the backup restore drill passed (6 files / 11,774 bytes).
- GitHub Actions [run 47505350062](https://github.com/clawahmed-web/abshdy/actions/runs/47505350062) passed the Node suite, backup verification, Android unit/build, and APK no-Internet-permission check. Browser interaction remains pending.

## Remaining

- Recovery requires the owner or member to have saved a one-time local code. There is no email or cloud account recovery. The owner should rotate and securely save a recovery code if the account predates this patch.
- Browser QA, accessibility review, deployment recovery procedure, and external security review remain open.
- Continue original PATCH-028 after CI.

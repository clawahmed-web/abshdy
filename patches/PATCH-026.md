# Original PATCH-026 — multi-user accounts and role access

Date: 2026-12-05  
State: Implemented locally; GitHub Actions and browser review pending.

## Delivered locally

- Added case-insensitive username login and public account summaries that do not include password hashes. Password-only login remains available solely for a legacy installation with one account.
- Added owner-only member creation, account listing, and enable/disable controls. Disabling a member revokes that member's active sessions; the owner cannot disable their own account.
- Restricted administration, queued device jobs, and sandbox execution to the owner role.
- Added cross-user checks for conversation/project/rule isolation, role denials, disabled-user login/session revocation, duplicate usernames, and hashed password storage.

## Verification

- Full combined Node suite passed 60/60. The backup restore drill verified 6 files / 11,774 bytes; syntax checks and whitespace checks passed.
- GitHub Actions is pending. No PATCH-026 commit has been pushed yet.

## Remaining

- Password change/recovery is original PATCH-027.
- The account UI has not been browser-tested. No recovery email, hosted identity provider, or cloud account storage is used.

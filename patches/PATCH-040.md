# PATCH-040 — local SQL approval and cancellation ledger

## Completed

- Added owner-only requests tied to an existing loopback read-only profile. Only one statically eligible `SELECT` is accepted, and a reason is required.
- The SQL and request/approval reasons are encrypted at rest. History returns them only to the owner. Audit events store action names and request IDs, not SQL or credentials.
- Approval is a separate action. It checks an explicit approval phrase, the exact SHA-256 query fingerprint, the current read-only profile, and a reason; it records `approved_not_run`. Pending requests can be cancelled. Every response reports `executed: false`.
- Added a bilingual owner UI to create, inspect, approve, and cancel requests. The UI states that approval does not execute SQL.

## Verification

- Full Node suite: 110/110 passed, including local HTTP coverage for owner auth, SELECT-only validation, required reasons, changed-query rejection, approval and cancellation state transitions, encrypted-at-rest SQL, and audit redaction.
- JavaScript syntax and whitespace checks passed.

## Remaining work

- There is still no database driver or execution path; no statement has been run. This is an approval ledger, not a live query history. Original PATCH-041 is next; original numbering is unchanged.

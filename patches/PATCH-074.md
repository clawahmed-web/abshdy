# PATCH-074 — worker credential validation and atomic local storage

## Scope
- Validate the exact worker credential schema before it is used or written.
- Require an HTTPS remote server origin (or explicit loopback HTTP), a UUID device ID, a 32-byte base64url device token, a bounded non-empty device name, and a parseable creation timestamp.
- Reject unexpected credential fields and malformed/truncated JSON.
- Persist enrollment credentials through a same-directory exclusive temporary file, flush it, then atomically rename it into place. Apply owner-only POSIX permissions (0600); Windows ACL behavior remains governed by the account and directory permissions.
- The worker validates its local credential file before constructing Authorization headers or making network requests.

## Tests
- Schema and token-format acceptance/rejection.
- Remote HTTP rejection and malformed IDs/tokens/timestamps/names/extra fields.
- Atomic initial write and replacement, temporary-file cleanup, read-back equality, and POSIX mode 0600.
- Truncated JSON rejection.

## Security boundaries
- The raw device token remains a bearer secret and is still stored locally because the worker must present it; this patch does not encrypt it at rest or add OS keychain integration.
- Atomic rename prevents partial JSON files during interruption, but does not protect against a compromised local account, malware, administrator access, or unsafe backup copies.
- On Windows, Node's POSIX mode bits do not provide a complete ACL policy; protect the data directory with the Windows account ACL.

## Verification
- Candidate branch: `chatgpt/patch-074-worker-credential-hardening`.
- Stacked on PATCH-073 PR #19, which is stacked on PATCH-071 PR #18.
- Exact-head CI pending. No merge, release, or physical worker test is claimed.

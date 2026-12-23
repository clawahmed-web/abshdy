# PATCH-071 — one-time device invitation lifecycle hardening

## Scope
- Centralize SHA-256 invitation hashing, validation, expiration, one-time claiming, and revocation.
- Compare stored hashes with constant-time equality and reject malformed tokens/records.
- Claim the invitation synchronously before the enrollment route's first await. Within one server process, only one concurrent request can claim a token.
- Roll back the in-memory claim and newly added device if persistence fails.
- Add owner-only `POST /api/admin/device-invites/revoke`. The owner supplies the raw invitation token; only an active, unused, unexpired invitation can be revoked. The raw token is never written to storage.

## Tests added
- Focused unit tests cover hash-only storage, exactly-once use, 32 concurrent claims, expiry boundary, malformed tokens/records, revocation, and rejection of already-used invitations.
- Server integration tests cover unauthenticated revocation rejection, owner revocation, rejection of revoked-token enrollment, 16 parallel enrollment attempts with exactly one success, replay rejection, and absence of raw tokens in `store.json`.

## Verification status
- Candidate branch: `chatgpt/patch-071-invite-hardening`.
- Stacked PR #18 on PR #16, itself stacked on PR #15.
- Baseline exact-head CI `51069902395` passed Node (279 passed, 2 skipped), backup, and Android preview; Chromium `51069902397` passed. The follow-up persistence-fault regression has been added after that baseline and requires a new exact-head CI run.
- Added an integration fault-injection test that makes the store target unwritable during enrollment and revocation, verifies in-memory rollback, restores the store, and confirms a subsequent save succeeds without leaking raw tokens.
- No multi-process transaction guarantee is claimed; concurrent claims are serialized only within one server process. Multi-process deployments need storage-level locking/transactions before relying on this guarantee.

## Safety
- Device tokens and invite tokens remain hash-only in persistent storage.
- Revocation does not revoke an already-enrolled device; device revocation remains a separate operation.
- No remote inference or new Android permission is introduced.

## Follow-up — save recovery and timestamp edge cases

- A failed atomic store write no longer poisons the serialized save queue; later saves recover while preserving write order.
- Integration fault injection exercises failed enrollment and revocation writes, verifies rollback and raw-token secrecy, restores the store, and verifies successful retry.
- Invitation consumption and revocation now consistently treat any non-null `usedAt`/`revokedAt` value—including numeric zero—as already used/revoked. Unit tests cover both zero-timestamp boundaries.
- Baseline Android preview and Node CI passed on the earlier exact head; follow-up exact-head CI for the save-recovery and timestamp changes is pending.
- Concurrency is guaranteed only within one server process. Multi-process deployments still require storage-level locking/transactions.


## PATCH-071 follow-up — invite issuance rollback and authorization

- Invitation issuance appends a single record without replacing the shared invitation array, avoiding lost updates when different invitations are created/enrolled/revoked concurrently. A failed write removes only the exact newly appended record.
- Added route-level coverage that a regular member receives 403 when attempting owner-only revocation, plus 12 parallel invite creations followed by 12 independent revocations.
- Extended persistence fault injection to failed invite creation, enrollment, and revocation; each failed write is checked for rollback and later retry behavior.
- Expired/used/revoked invitation history is retained for now rather than pruned during concurrent request handling; safe bounded compaction is a separate follow-up.
- Exact-head CI for these additional changes is pending.


## Concurrency note
- Invitation issuance no longer replaces the shared invite array. It appends one record and removes only that exact record if its persistence fails, so concurrent operations on other invitations are not rolled back accidentally.
- Added a route regression that creates 12 invitations concurrently and revokes all 12 independently.
- Expired/used/revoked records are intentionally retained for now; safe bounded history compaction is not part of this patch.


## Final exact-head verification — 2026-12-23

This section supersedes earlier pending-CI notes in this file.

- Exact candidate head: `edccc3c7adf52f8a2955d7d7e9dbacde8b7922be`.
- V120 run [51298194133](https://github.com/clawahmed-web/abshdy/actions/runs/51298194133): Node suite **286 total, 284 passed, 0 failed, 2 skipped**; syntax checks, backup restore drill, and full source packaging passed.
- Android preview job passed: debug APK build, bundled offline model verification, strict offline APK no-INTERNET permission check, unified APK build/tests, unified APK identity/permission/model verification, and artifact uploads.
- Chromium run [51297654117](https://github.com/clawahmed-web/abshdy/actions/runs/51297654117) passed on code-identical parent `2b3db87f81344204229ac8a6ed1526fc4001e2c1`; the only subsequent change to the exact candidate head was README documentation.
- Artifacts were created for Android preview, strict offline regression APK, and V120 source. These are CI artifacts, not a claim of physical-device testing.
- PR #18 remains Draft/Open and unmerged. It is stacked on PR #16, which is stacked on PR #15; preserve that order.
- The invitation single-use guarantee is process-local. Multi-process storage locking/transactions and safe bounded history compaction remain future work. Physical Android testing remains outstanding.

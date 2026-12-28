# PATCH-098-F1 — reconcile worker lease restart tests

## Root causes confirmed from exact-head Node logs

- The expired-lease HTTP regression restarted the server, which intentionally recreates the in-memory owner session map. The test then used the pre-restart owner cookie and received HTTP 401 for an owner-only job-creation request. The worker bearer token is separate and remains persisted.
- The persistence rollback regression asserted absent optional lease/result properties were exactly `undefined`, while persisted JSON may normalize absent fields to `null`.
- The restart regression inspected the raw store and expected plaintext result text, although worker results are encrypted at rest with AES-256-GCM. The authenticated admin detail endpoint decrypts the result for authorized inspection.
- The expired-lease-after-restart regression inherited the expired owner cookie after a prior server restart and attempted an owner-only job-creation request before re-authenticating.

## Changes

- Re-authenticate the owner after server restarts before owner-only API operations; do not weaken or persist in-memory sessions to satisfy tests.
- Use nullish assertions for optional persisted lease/result fields.
- Assert the stored result remains an encrypted object, then verify the authenticated admin job-detail endpoint returns the decrypted result.
- Preserve worker bearer-token authentication and stale-lease rejection.

## Verification

- PATCH-098 exact-head run 52257123953: Node completed 334 tests: 328 passed, 4 failed, 2 skipped; Android preview passed.
- Confirmed failures: expired HTTP lease test HTTP 401 vs 201; rollback test null vs undefined; restart test encrypted object vs plaintext; expired lease restart test HTTP 401 vs 201.
- PATCH-098 signal tests 316–320 passed in the same run.
- F1 exact-head Node, backup/source packaging, Android and Chromium Actions are required. No local execution or physical-device test is claimed.

## Safety and limitations

Authorization checks remain unchanged. Owner sessions remain in-memory and require login after server restart. Worker tokens remain hashed at rest. No Android permissions or app-control behavior changed; banking, wallet and payment apps remain excluded; no lock/accessibility bypass. No live Ollama, remote worker, or physical handset test is claimed.

# PATCH-068-H3 — bounded transfer stream progress

## Change
Hardened Android chat-transfer bounded input reading against InputStream implementations that temporarily return zero from a non-empty bulk read. The reader now performs a single-byte fallback, preserving the byte ceiling and guaranteeing forward progress rather than spinning indefinitely.

## Tests
Added a deterministic JVM regression fixture that returns zero twice before yielding bytes and verifies exact byte preservation. Existing size-limit coverage remains in place.

## Verification
This patch is committed from the current develop SHA. GitHub Actions verification is required on the exact resulting SHA; no handset or real peer test is claimed.

## Next
Resolve any CI failures, then continue H2 encrypted cross-platform file round-trip verification. Keep peer pairing and bank/payment-app exclusions unchanged.

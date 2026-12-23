# PATCH-073 — trusted reverse-proxy and worker URL guard

## Security changes
- `ABSHDY_TRUST_PROXY=true` now trusts forwarded HTTPS only when the direct TCP peer is loopback. A non-loopback reverse proxy must be configured by its exact peer IP in a comma-separated allowlist.
- `X-Forwarded-Proto` is accepted only as one exact HTTPS value from a trusted proxy. Ambiguous comma-separated values fail closed.
- Server cookie/security checks use the same trusted-proxy policy.
- Worker enrollment and the worker runtime share a URL parser: remote hosts require HTTPS; HTTP is allowed only for explicit loopback hosts, including IPv6 loopback. URL userinfo, non-root paths, query strings, and fragments are rejected.
- Every worker-to-server request uses a shared fetch wrapper with `redirect: "error"`, so invite/device credentials and request bodies cannot be forwarded through HTTP downgrade or cross-origin redirects.

## Tests
- Proxy tests cover encrypted sockets, loopback-only boolean trust, exact IP allowlists, spoofed forwarded headers, protocol ambiguity, and disabled trust.
- Worker URL tests cover localhost/IPv4/IPv6 loopback, remote HTTP rejection, remote HTTPS acceptance, unsupported schemes, credentials, and ambiguous origins.
- Existing `test/peer-bridge-tls.test.mjs` exercises real TLS certificate validation with an ephemeral self-signed test certificate and rejects an untrusted CA. This is a test fixture, not a production certificate.
- A live reverse-proxy deployment and certificate from a public/trusted CA still require deployment-level verification.

## Deployment
- Same-host proxy: set `ABSHDY_TRUST_PROXY=true` only when the proxy connects to the app over loopback.
- Separate fixed-IP proxy: set `ABSHDY_TRUST_PROXY=10.0.0.8,10.0.0.9` to the actual TCP peer IPs seen by the app.
- The proxy must overwrite `X-Forwarded-Proto`, not append user-supplied values. Restrict direct access to the backend port.

## Verification
- Candidate branch: `chatgpt/patch-073-proxy-tls-guard`.
- Stacked on PATCH-071 PR #18. Exact-head CI is pending.
- No live public TLS endpoint, remote worker, or production reverse-proxy deployment is claimed.


## Verification update — 2026-12-23

The earlier pending-CI note above is superseded for the code-bearing candidate:

- V120 run [51119298033](https://github.com/clawahmed-web/abshdy/actions/runs/51119298033) passed on documentation checkpoint `491ccfa9be590771fe1632bf6f74057f8586b88e`: Node **293 total, 291 passed, 0 failed, 2 skipped**, syntax checks, backup restore drill, and source packaging.
- Android preview passed the debug build, offline model verification, strict offline no-INTERNET check, unified APK build/tests/identity/permission/model verification, and artifact uploads.
- Chromium run [51118970292](https://github.com/clawahmed-web/abshdy/actions/runs/51118970292) passed on code-bearing commit `68a7f0779f066a048cc0e3c4bd38ca936d04763f`.
- The V120 CI result is tied to the recorded candidate branch and is not evidence of a public production reverse-proxy deployment or a physical worker device.
- PR #19 remains Draft/Open/Unmerged and stacked on PATCH-071 PR #18. No merge or release is claimed.

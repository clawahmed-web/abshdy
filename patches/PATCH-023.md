# PATCH-023 — session-cookie security regression coverage

Date: 2026-12-05  
State: Verified locally; GitHub Actions result pending.

## Delivered

- Expanded owner setup, login, and logout checks for `Path=/`, `HttpOnly`, `SameSite=Strict`, correct `Max-Age`, and the absence of an unnecessary `Domain` attribute.
- Verified plain loopback HTTP does not set `Secure`, while a trusted HTTPS proxy does set it on both issued and cleared cookies.
- Verified the trusted-proxy logout cookie clears the session and the invalidated session cannot authenticate afterward.
- No runtime cookie behavior needed changing; this patch protects the existing behavior against regressions.

## Verification

- `node --check server.mjs`, `node --check web/app.js`, and `node --check test/server.test.mjs` passed.
- `node --test test/*.test.mjs` passed 50/50, including the new plain-HTTP and trusted-proxy cookie cases. Loopback access required approved local test execution.
- `node scripts/restore-drill.mjs` passed: 6 files / 11,774 bytes restored and verified; temporary output removed.
- `git diff --check` passed. GitHub Actions is pending the develop update.

## Remaining

- Confirm the HTTPS proxy is configured to overwrite forwarded-protocol headers before enabling `ABSHDY_TRUST_PROXY=true` in a deployment.
- Next original item: PATCH-024, review the same-origin write guard and security headers.


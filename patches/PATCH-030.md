# PATCH-030 — Security review and threat model

## Review scope and limits

This is a manual source review of the current `develop` tree at `0ce416ac56c897ee7e890e8181fa0b81589b7ab4`. It covered the Node server, authentication and session handling, request parsing, image/OCR and mesh processing, library files, local process execution, static web serving, Android manifest, packaging filters, and the security-related tests. The branch's latest CI run passed, including 72/72 Node tests, backup restore, Android tests/build, and the APK permission check.

This is not a separate human penetration test or an independent third-party review. No exploit testing was performed against a public deployment, reverse proxy, physical phone, or untrusted network. The original PATCH-030 requirement is therefore only partially complete until an independent reviewer checks this model and the open findings are resolved or accepted.

## Assets

- Owner and member passwords, recovery codes, session cookies, and device bearer tokens.
- Conversation text, image attachments, OCR results, project rules, and uploaded library files.
- Local encryption key and the encrypted provider/device/job records that depend on it.
- Local Ollama prompts and models, Tesseract input files, TripoSR models and temporary images, generated OBJ/STL files, and packaging backups.
- Server process, local filesystem, browser session, Android app data, and any machine reachable through configured model endpoints.

## Trust boundaries and assumptions

1. Browser or Android UI to the Node HTTP server. The server binds to `127.0.0.1` by default. `ABSHDY_HOST` can change that; remote use depends on operator networking and proxy configuration.
2. Node server to the local filesystem. The JSON store contains conversation and account records; library bytes are stored separately. The provider key and selected device/job payloads are encrypted, but the whole store and library are not encrypted at rest by the application.
3. Node server to inference tools. Ollama uses `OLLAMA_URL` (loopback by default); local OCR pins its endpoint to `127.0.0.1`; TripoSR and Tesseract are launched as local processes with bounded time/output and temporary files.
4. Android app to Android storage and imported model files. The inspected manifest disables backup, disables cleartext traffic, and contains no Internet permission.
5. Remote device worker endpoints use expiring one-use enrollment invites and hashed bearer tokens. They become reachable only when the operator exposes the server and configures a trusted HTTPS path.

## Threats and controls observed

| Threat | Existing control | Remaining limit |
| --- | --- | --- |
| Password guessing or session theft | Scrypt password hashes, timing-safe comparisons, random in-memory sessions, eight-hour HttpOnly/SameSite=Strict cookies, per-address login/recovery throttling | Throttle state is in-memory and per-process; proxy clients can share one address. Setup and login do not consistently cap password length, while password change/recovery cap new passwords at 1,024 characters. |
| Cross-site request forgery and browser injection | Same-origin check when `Origin` is present, strict cookies, JSON APIs, CSP, `nosniff`, frame denial, and text-based DOM rendering | Missing `Origin` is accepted. The cookie and JSON constraints lower browser CSRF exposure but do not replace an explicit policy for state-changing requests. |
| Malformed/oversized image or file upload | 28 MiB request cap; 8 MiB chat/OCR cap; 20 MiB reconstruction cap; canonical Base64 and image-signature checks; library file cap; image pixel/output bounds | Request bytes are accumulated before endpoint authentication; there is no global concurrent-request or per-user storage quota. Multiple authenticated 8 MiB library uploads can consume disk. |
| Malicious local inference input or runaway child process | Fixed local OCR command arguments, isolated temporary directories, OCR timeout/output caps, offline environment flags for TripoSR, subprocess time/output limits, OBJ output size check | Local model/runtime packages remain part of the trusted computing base; no hostile-model or dependency sandbox audit was performed. |
| Data theft from a copied or readable data directory | Passwords are hashed; provider key and selected device/job payloads use AES-GCM; packaging excludes runtime data and model weights | Conversations, user metadata, and uploaded library bytes are plaintext on disk. Local OS account and disk encryption are required to protect a stolen device or copied data directory. |
| Accidental secret/model publication | `.gitignore` covers common credential, model, database, and build artifacts; package filtering rejects known secret patterns; previous 174-commit scan found no matching high-confidence secret paths | Pattern scans can miss secrets and the archive exception means ZIP contents are not recursively secret-scanned by the packaging helper. Public-history review is not a guarantee that no secret was ever published. |

## Findings requiring action

### F-1 — Owner setup can be exposed through a local reverse proxy (High, deployment-dependent)

`POST /api/auth/setup` authorizes initial account creation by checking `req.socket.remoteAddress` for loopback. With a reverse proxy on the same machine, Node sees the proxy's loopback address even when the original visitor is remote. If the proxy publishes the setup route while no owner exists, a remote visitor may create the first owner account. The default loopback-only server avoids this exposure unless the operator publishes it.

**Required action:** before any remote deployment, either keep setup inaccessible at the proxy until a local owner is created, or change setup to require a one-time local secret / verified client address from a specifically trusted proxy. Do not treat `X-Forwarded-For` as trustworthy unless the proxy overwrites it and proxy trust is explicitly configured. Add a regression test for the chosen behavior.

### F-2 — External inference remains configurable despite the local-only project policy (Resolved by original PATCH-050)

Paid-provider support is disabled in fresh settings, but the owner settings route accepts an HTTPS provider URL and API key after an approval phrase. Both normal and streaming chat send conversation messages to that provider when enabled. The server also allows `OLLAMA_URL` to be set to a non-loopback endpoint. These are not used by the default configuration, but they mean the local-only policy is not technically enforced.

**Resolution:** PATCH-050 removed the provider UI and enable route, rejects `paidEnabled: true`, clears legacy encrypted provider settings at startup, and restricts Ollama to literal HTTP loopback addresses without redirects. Tests send both a text prompt and image while a remote URL is configured and observe no external fetch. This closes the app's configurable external inference paths; it does not audit arbitrary third-party software running on the device.

### F-3 — Request-body memory can be exhausted before authentication (Partially mitigated by original PATCH-050)

Every API mutation reads and buffers up to 28 MiB before route-level authentication. The byte cap bounds one request but concurrent requests are not globally bounded, so an exposed server can allocate substantial memory for unauthenticated traffic.

PATCH-050 caps concurrent request-body reads at two and applies a 30-second absolute receive timeout. This bounds the number of bodies buffered while they arrive, including unauthenticated traffic. Route authentication still occurs after body parsing, and the generic 28 MiB cap remains; early route-specific authentication/limits and trusted-proxy limits are still recommended before any remote exposure.

### F-4 — No per-user library storage quota (Medium)

An authenticated user can repeatedly upload individual files up to 8 MiB. The inspected route has no total count or byte quota, so one account can fill the local disk.

**Required action:** add per-user/project file-count and total-byte quotas, with tests for exact-limit and over-limit behavior and clear cleanup semantics.

### F-5 — Plaintext local data requires OS-level protection (Medium, at-rest risk)

Conversation content, account metadata, and library files are stored unencrypted. A local account compromise, backup copied by another user, or disk theft can expose them. This is distinct from provider-key encryption and from network encryption.

**Required action:** document restrictive data-directory permissions and device/disk encryption; consider an opt-in encrypted-at-rest store with recovery and migration tests.

## Positive controls verified in source

- Loopback is the default bind; setup checks the direct socket address; session cookies are HttpOnly and SameSite=Strict.
- Cross-origin requests with a mismatched `Origin` are rejected; CSP disallows objects and third-party scripts/connections.
- Static paths are resolved and checked to remain beneath `web/`; uploads are returned as attachments with `nosniff`.
- Image payloads are checked for allowed MIME, canonical Base64, and matching file signatures before OCR/chat processing.
- Tesseract/TripoSR use temporary files and time/output bounds; local OCR refuses a non-loopback endpoint.
- Android has `allowBackup="false"`, cleartext disabled, and no Internet permission.
- Packaging excludes runtime data, credentials, local model weights, and generated build outputs.

## Completion and next work

The threat model and source review are recorded, but PATCH-030 remains `[~]`: a separate independent review and remediation/acceptance of F-1 through F-5 are outstanding. The next original checklist item is PATCH-031. The user's active 3D test was not opened or inspected during this review; browser verification remains with the user.

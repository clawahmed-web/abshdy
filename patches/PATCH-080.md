# PATCH-080 — production TLS/proxy deployment review

## Scope
- Provide an Nginx example for same-host TLS termination without exposing the Abshdy Node port or local Ollama endpoint.
- Redirect HTTP to HTTPS, terminate TLS at the proxy, overwrite forwarded protocol and client-address headers, and proxy only to loopback.
- Disable response buffering so server-sent event streams remain usable.
- Document proxy trust, certificate renewal, firewall boundaries, local secret/data permissions, redacted logging, encrypted backups and restore drills.
- Add static regression checks for the checked-in example.

## Verification
- Baseline PATCH-079 exact-head V120 run 51286992758 passed Node tests and Android preview. Preview publication was skipped by workflow conditions.
- PATCH-080 exact-head CI is pending.
- The new test validates configuration text only; it does not execute Nginx or validate a live TLS handshake.

## Operational checklist
1. Replace example hostname and certificate paths.
2. Keep Node bound to 127.0.0.1; do not publish TCP 8787 or Ollama 11434.
3. Use ABSHDY_TRUST_PROXY=true only when the proxy connects from loopback. A separate proxy host requires exact peer-IP allowlisting, never a broad subnet.
4. Ensure the proxy overwrites X-Forwarded-Proto and X-Forwarded-For; do not append client-supplied forwarding chains.
5. Automate certificate renewal and alert on expiry or failure.
6. Restrict data directory, encryption key, worker-token files and backups to the service account; keep secrets outside Git and web roots.
7. Redact cookies, Authorization headers, device/invite tokens, prompts and message bodies from logs.
8. Encrypt backups, keep a separate recovery copy, and perform isolated restore drills.

## Limitations
No public DNS, public certificate, production Nginx instance, firewall, cloud secret manager, off-host backup target, remote worker, or physical Android device was tested. Do not claim production readiness from this template.

## Resume
Verify exact-head PATCH-080 Node and Android jobs. If they pass, continue operational acceptance gaps under item 080; do not mark item 080 complete until real deployment and restore evidence exists.

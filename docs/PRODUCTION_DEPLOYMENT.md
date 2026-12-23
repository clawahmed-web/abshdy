# Production deployment checklist (operator-run)

This is a template, not a deployment script. The sample assumes Nginx and Node run on the same host.

## Network boundary
- Bind Abshdy to 127.0.0.1; expose only Nginx ports 80/443.
- Keep Ollama bound to loopback; never publish port 11434.
- Do not expose Node port 8787 directly, including through container port mappings.
- Redirect HTTP to HTTPS, use a certificate for a domain you control, and permit TLS 1.2/1.3.
- Automate renewal and monitor certificate expiry/failure.

## Reverse-proxy trust
- With same-host Nginx, ABSHDY_TRUST_PROXY=true is limited by the app to loopback peers.
- With a separate proxy host, use exact proxy peer IPs in the comma-separated allowlist. Do not use CIDR ranges or the boolean setting.
- Overwrite X-Forwarded-Proto and X-Forwarded-For; do not append client-supplied forwarding chains.
- Keep worker fetch redirects disabled so credentials cannot be forwarded to another origin.

## Secrets and local data
- Run under a dedicated unprivileged OS account.
- Restrict the data directory, .encryption-key, store.json, worker-token files and backups to that account.
- Never commit credentials, invite/device bearer tokens, cookies, encryption keys, model weights, or .env files.
- Store secrets outside the repository and web root. Cloud secret-manager integration is not implemented.
- Redact Authorization, Cookie, invite/device tokens, prompts and message bodies from logs.

## Backups and recovery
- Encrypt backup copies and keep a recovery copy outside the application host.
- Define retention/access controls before storing user data off-host.
- Restore into an isolated temporary directory and verify the store and encryption key together.
- Do not rotate/delete the encryption key until a verified recovery plan exists.

## Acceptance evidence still required
- Public DNS and valid publicly trusted certificate; external hostname/chain validation.
- Firewall scan confirming 8787 and 11434 are not public.
- Live reverse-proxy test with trusted and untrusted peer addresses.
- Off-host encrypted backup and documented restore drill.
- Remote worker HTTPS test with credential rotation/revocation.

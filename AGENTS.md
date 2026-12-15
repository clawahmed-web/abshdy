# Abshdy repository instructions

## Work in small, resumable patches

1. Read PROJECT_STATUS.md, patches/README.md, and the newest patches/PATCH-NNN.md before changing code.
2. Work on develop. Keep each patch focused, test it, and add a patch note containing verified changes, exact test results, remaining items, and the next patch ID.
3. After a successful patch, update the 120-item checklist, CHANGELOG.md, and PROJECT_STATUS.md; commit that patch before starting the next patch.
4. Push each successful commit to develop when the authorized GitHub connection is available. Do not force-push. Do not merge to main until a release milestone has been reviewed.
5. If the remote has commits or files not present locally, inspect and reconcile them. Never overwrite, delete, reset, or rebase away existing remote work. Stop if a safe merge cannot be made.

## Verification and claims

- Run npm test and the relevant syntax/build checks after code changes. Record skipped checks and their reason.
- Mark a feature complete only when its behavior was tested. Use partial for implemented adapters without a real integration run, and not started for missing functionality.
- Do not claim that code, a model, an Android APK, a deployment, or a remote device was tested unless it actually was.
- Preserve the V1 source archive in backups/Abshdy_V1_prototype.zip.

## Secrets and data

- Never commit passwords, API keys, OAuth tokens, device tokens, .env files, data/, model weights, private conversation data, or signing keys.
- Enforce the owner's local-only architecture: do not add paid/hosted inference, API-key providers, or remote Ollama endpoints. Ollama URLs must use this device's loopback address.
- Keep code execution disabled unless the owner approves it and the preloaded Docker runner has been reviewed.
- Remote device traffic must use HTTPS. The default server bind remains 127.0.0.1.
- Do not expose Ollama or this development server directly to the public internet.

## Scope

- Website and Android only. Do not add iOS work.
- Prefer built-in Node.js modules; keep the default path free and local.
- Keep Arabic and English UI text accessible, responsive, and safe from HTML injection.
- Read patches/README.md for the current scope and actual completion state.

## G4 owner clarification — one user APK

Publish one unified Android preview with package com.abshdy.app, on-device inference unchanged, and in-app direct network master switch default off for each new activity. Direct network providers require separate opt-in and per-request review. Keep the no-INTERNET debug variant as CI regression only. Do not add paid/hosted inference or expose Ollama. Previous separate Connected installation is not automatically migrated; do not advise deleting existing data. See PATCH-068-G4.

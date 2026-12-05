# PATCH-034 — verify the JavaScript Docker execution plan

## Completed

- Extracted the Docker command plan into `buildSandboxPlan`, shared by the execution path and direct tests.
- JavaScript runs in the locally preloaded `node:20-alpine` image. The plan disables networking, uses a read-only root filesystem, drops Linux capabilities, disables privilege escalation, runs as UID/GID 65534, limits memory/CPU/process count, and gives `/tmp` a small `noexec,nosuid` tmpfs.
- JavaScript source is passed through stdin rather than interpolated into a shell command. The plan includes a seven-second process timeout and bounded output buffer.
- Unsupported languages are rejected before Docker is called. Existing API authorization and owner approval requirements remain in place.

## Verification

- Three new tests cover the JavaScript isolation flags/source transport, Python plan parity, and unsupported-language rejection.
- Full Node suite: 83/83 passed. JavaScript syntax and `git diff --check` passed. The backup restore drill restored 6 files / 11,774 bytes and removed its temporary directory.

## Remaining work

- Docker is not installed in the current shell. These tests verify the command the application constructs, not Docker's actual enforcement. Real JavaScript execution, attempted network/file access, resource exhaustion, and timeout behavior remain unverified.
- Original PATCH-035 is next. Original numbering is unchanged.

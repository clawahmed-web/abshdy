# PATCH-036 — prepare live Docker isolation checks (partial)

## Completed

- Added `npm run verify:sandbox` / `node scripts/verify-sandbox.mjs`. It refuses to download Docker or images and requires both approved images to already exist locally.
- The opt-in harness attempts outbound network access, reads/writes a temporary host sentinel, writes outside the container's writable tmpfs, allocates beyond the memory limit, and runs bounded infinite-loop probes in both JavaScript and Python.
- Timed-out or oversized-output runs now have unique validated container names; the server force-removes that exact container before reporting the failure.
- Added regression tests for generated container names and exact, validated forced-removal arguments.

## Verification

- Full Node suite passed 86/86; server, test, and verification-script syntax checks passed; `package.json` parsed; `git diff --check` passed.
- The live harness was invoked but could not proceed: Docker is not installed in this shell. No Docker image or network resource was downloaded.

## Remaining work

- PATCH-036 remains `[~]` until the harness passes with the local images and Docker daemon. It must demonstrate blocked network/host-file access, memory containment, timeout, and that no timed-out container remains.
- Original PATCH-037 is next. Original numbering is unchanged.

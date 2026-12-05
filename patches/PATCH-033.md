# PATCH-033 — separate writing code from running it

## Completed

- The sandbox page now says that writing or generating code in chat does not execute it. The text area is the source preview; the user must click Run and approve a confirmation dialog before each run.
- The confirmation describes a one-time run in local Docker with no network and no mounted host files, matching the configured `--network=none` and lack of volume mounts.
- Results are labeled as output from the local Docker container, show exit code/stdout/stderr separately, and state that output does not prove correctness. Timeouts are called out.
- Arabic and English messages are available.

## Verification

- Static UI integration assertions verify the explanation is present, confirmation occurs before the `/api/execute` request, and result provenance is shown.
- JavaScript syntax checks and the full Node suite passed (80/80); `git diff --check` passed with the repository's CRLF whitespace setting.
- GitHub Actions [run 47527164286](https://github.com/clawahmed-web/abshdy/actions/runs/47527164286) passed Node, backup restore, Android build/unit, and APK no-Internet-permission checks.

## Remaining work

- Docker is not installed in the current shell, so no live container run, cancellation, timeout, or result rendering in a real browser was tested.
- The server still requires the owner to enable the sandbox after its approval phrase and required Docker images are installed. Original PATCH-034 is next; original numbering is unchanged.

# Abshdy Autonomous Development Engine

## Current implementation boundary

This first engine increment provides a durable local checkpoint, patch-ledger parsing, next-item reporting, a local-only Ollama health probe, and repeatable cloud/local verification. It deliberately does **not** generate, apply, or execute AI-authored source changes. The repository's AGENTS.md requires the Docker execution boundary to be reviewed and explicitly approved before code execution is enabled. The engine enforces that boundary rather than silently bypassing it.

## Repository and branch baseline

- Repository: `clawahmed-web/abshdy`
- Current integration base: `chatgpt/patch-068-r9-model`
- Existing stable development branch: `develop`
- `main` is an older initial baseline. Do not merge the recovery candidate into `develop` or `main` until the R-series runtime acceptance gate is reviewed.
- Latest inspected recovery candidate: PATCH-068-R9. Its Android model upgrade and dual-APK acceptance remain provisional.

## Modes

Run from the repository root:

~~~sh
node scripts/autonomous-engine.mjs status
node scripts/autonomous-engine.mjs status --json
node scripts/autonomous-engine.mjs resume
node scripts/autonomous-engine.mjs doctor
npm test
npm run verify:backup
~~~

- **cloud**: GitHub-hosted Ubuntu runner executes Node regression tests and uploads a JSON checkpoint.
- **local**: Windows self-hosted runner executes the same Node tests, validates the preserved V1 backup, and probes Ollama only at `127.0.0.1:11434`.
- **hybrid**: both verification jobs run. Cloud does not receive access to the local model or private device.

The checkpoint is stored outside the checkout at `~/.abshdy-autonomous-engine/state.json` (Windows: the current runner account's home directory). It contains only repository/branch/commit identifiers, ledger counts, the next open item and timestamps. It contains no prompts, chat content, model output, credentials or user files.

## Register the local Windows runner

1. In GitHub, open **Settings → Actions → Runners → New self-hosted runner** for this repository.
2. Select **Windows x64** and follow GitHub's current installation/configuration commands on the development PC.
3. Add the custom runner label `abshdy-local`.
4. Run the runner under a dedicated, non-administrator Windows account. Do not expose the runner service or Ollama port to the LAN/public internet.
5. Keep Ollama bound to loopback. The engine probes only `http://127.0.0.1:11434/api/version`.
6. Start the runner and confirm it is shown as **Idle** in GitHub Actions.

Do not install this runner on a machine containing sensitive accounts unless its job permissions and local filesystem boundary have been reviewed. A self-hosted runner executes repository workflow code, so only run trusted branches and reviewed workflows.

## How to start

Open **Actions → Abshdy Autonomous Engine → Run workflow** and select the engine branch. Choose:

- `hybrid` to run cloud and local verification,
- `cloud` for hosted Node checks only,
- `local` for the Windows runner only.

The local job stays queued until a matching runner is online. The workflow has read-only repository permissions and cannot push commits or merge branches.

## Automatic patch-writing phase — intentionally gated

Before enabling autonomous code changes, review the existing Docker runner implementation and prove, on the local PC, that it has:
- no network access;
- read-only source mounts except a dedicated disposable workspace;
- non-root execution and dropped capabilities;
- CPU, memory, process-count and wall-clock limits;
- no host Docker socket, secrets, credentials, home-directory mounts or signing keys;
- bounded logs, cancellation and cleanup after failure.

Then add a separately reviewed coding-agent adapter that talks only to the local Ollama endpoint, emits a bounded patch proposal, validates every changed path, applies changes only in a disposable worktree/container, runs the required tests, and commits only verified diffs. Never let model output become an unrestricted shell command. No hosted/paid inference, API-key provider, remote Ollama, auto-merge to main or weakening of project safety rules is permitted.

## Known limits of this increment

- GitHub Actions cannot run on the PC while the self-hosted runner is offline.
- Scheduled workflows run only after the workflow exists on the repository's default branch; this branch is not merged into `main`.
- A workflow run is finite. The checkpoint enables a later run to resume reporting, but this increment does not create an infinite background process.
- The current local PC runner is not registered by this commit; the owner must complete the GitHub runner setup once.
- Physical Android, microphone, acoustic TTS and real model-quality checks still require their respective device acceptance tests.


## Checkpoint resume semantics

The engine validates the saved checkpoint schema, repository identity, branch name and full Git commit SHA before calling it resumable. It always re-reads the patch ledger from the checked-out source; old counts are historical evidence only and are never used to skip current work. A branch change or malformed/foreign checkpoint starts a fresh checkpoint rather than resuming the wrong work. The prior next-item ID and whether HEAD advanced are included in the status report.

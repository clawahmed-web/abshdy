# PATCH-029 — Local repository and package hygiene

## Completed

- Extended `.gitignore` for credentials/secrets, local inference weights, databases, logs, and generated Android artifacts.
- Excluded the complete local `models/` folder and database files from generated release ZIPs.
- Added tests that verify Git ignore matching and that local model metadata/weights never enter a generated package.
- Scanned the 174 commits reachable from the local Git refs for common high-confidence GitHub, AWS, Google, Stripe, Slack, and private-key signatures. No matching paths were found.

## Verification

- Local Node suite: 69/69 passed.
- `node --check scripts/package.mjs` and `node --check test/server.test.mjs`: passed.
- V1 restore drill: passed; temporary restore removed.
- GitHub Actions [run 47517914651](https://github.com/clawahmed-web/abshdy/actions/runs/47517914651): Node tests, backup restore, Android unit/build, and APK no-Internet-permission checks passed.

The history scan checks known token formats only; it cannot prove that every kind of secret is absent.

## Next

- Continue original PATCH-030 security review and threat model.
- Keep geometry-level 3D editing as the user's product priority; robust hole repair/fill, mesh segmentation, and boolean add/cut remain open.

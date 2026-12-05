# PATCH-038 — local read-only database profiles

## Completed

- Added owner-only local profiles for PostgreSQL and MySQL. Profiles accept only the exact loopback hosts `127.0.0.1` and `::1`, validate ports and required fields, and reject any access mode other than read-only.
- Credentials are encrypted with the existing local AES-256-GCM store key before persistence. API responses and the profile list omit credential material; create/delete actions are audited without secrets.
- Added Arabic/English settings UI to create, list, and delete profiles. The interface tells the owner to use a database account that already has read-only grants.
- No database driver or query connection is added in this patch. The saved read-only label cannot prove the database user's actual grants.

## Verification

- Full Node suite: 101/101 passed, including the loopback HTTP integration test for authentication, remote-host/write-mode rejection, encrypted persistence, secret-free responses, listing, and deletion.
- JavaScript syntax checks and `git diff --check` passed.
- GitHub Actions [run 47530445051](https://github.com/clawahmed-web/abshdy/actions/runs/47530445051) succeeded for the corrected PATCH-038 head, including the Android preview artifact. The immediately superseded first commit's run was cancelled after the missing-module correction was pushed.

## Remaining work

- No PostgreSQL/MySQL server was contacted, and database permissions have not been verified against a real engine.
- Browser interaction and responsive layout were not checked while the user's 3D preview test is in progress.
- Original PATCH-039 is next: explain execution plans and database errors using known examples and expected results. Original numbering is unchanged.

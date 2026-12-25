# PATCH-039 — local execution-plan and database-error guidance

## Completed

- Added local, bounded text review for common PostgreSQL, MySQL, and SQLite plan markers and database error codes/messages. It identifies common scans, index access, temporary sorting, constraints, missing objects, locks, authentication, and connection failures.
- Output is fixed bilingual guidance based only on the pasted text. It does not echo the plan or error, call an API/model, connect to a database, or execute SQL. Unknown plan/error formats stay explicitly unclassified.
- Fixed the existing DBA UI's missing `web/sql-review.js` browser module. Static integration checks now confirm that the SQL and diagnostics modules are served and both forms render results locally.
- Added input-size limits and regression fixtures for expected findings and non-echoing of pasted sensitive text.

## Verification

- Focused SQL and database-diagnostics tests: 18/18 passed.
- Full Node suite: 109/109 passed, including HTTP checks that the browser modules are served and diagnostics do not call the API.
- JavaScript syntax checks passed.
- GitHub Actions [run 47531497103](https://github.com/clawahmed-web/abshdy/actions/runs/47531497103) passed after retry: Node, backup, Android build, and APK no-Internet-permission checks succeeded. Android preview artifact [15938206595](https://github.com/clawahmed-web/abshdy/actions/runs/47531497103/artifacts/15938206595) was uploaded. The first attempt hit Maven Central HTTP 429; the retry succeeded.

## Remaining work

- No actual database or schema was used. Heuristics do not replace the engine's documentation or an administrator's review; plan formats vary by version, and no visual browser review was performed.
- Original PATCH-040 is next: owner-visible execution history, cancellation, and explicit approval before any future query execution. Original numbering is unchanged.

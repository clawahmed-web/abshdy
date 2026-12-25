# PATCH-032 — database guidance without assumed connectivity

## Completed

- Split the chat selector into separate `Code` and `DBA / SQL` options.
- Added a dedicated DBA system prompt that assumes no live database connection unless a tool confirms one; it works only from user-provided schema, sample rows, plans, and errors.
- The prompt asks for the database engine/version and relevant schema, discourages sharing credentials or personal data, prefers catalog/`SELECT` inspection, and distinguishes `EXPLAIN` from executing `EXPLAIN ANALYZE`.
- Production writes and migrations require scope, risks, preview/row-count checks where appropriate, and a verified backup/rollback discussion. SQL is labeled unexecuted unless actual tool evidence exists.

## Verification

- `node --check` passed for the server, web app, prompt module, and prompt tests.
- API integration test confirms the served UI contains the DBA option and a streamed DBA request sends the no-live-connection/SELECT-only guidance to the model, while project-specific context remains scoped.
- Full Node suite: 80/80 passed, including eight prompt regression tests. The test files ran directly with `node --test`; `npm` is unavailable in this shell.

## Remaining work

- Prompt tests do not prove SQL correctness or model behavior. Review representative SQL, backup, and migration answers using the owner's local model and database examples before marking PATCH-032 complete.
- No database driver, live connection, or query execution was added. Original PATCH-033 is next; original numbering is unchanged.

# PATCH-037 — local SQL review and EXPLAIN templates

## Completed

- Added a DBA-only local SQL review panel for PostgreSQL, MySQL, and SQLite. It has no database driver and never sends SQL to the server or a database.
- The static analyzer accepts only a single direct `SELECT` as eligible for an EXPLAIN template. It rejects writes/DDL, `SELECT INTO`, locking reads, CTEs, unsupported dialects, multiple statements, malformed quotes/comments, and oversized input.
- It builds the dialect-specific non-executed `EXPLAIN` form and warns that static checks cannot validate schema, syntax, user-defined function side effects, query cost, or correctness.
- Results use `textContent`; displayed SQL is not interpreted as HTML. Arabic and English UI text is present.

## Verification

- SQL analyzer suite: 10/10 passed across three dialect templates, rejection rules, comment/quote handling, statement boundaries, and safety warnings.
- Full Node suite: 96/96 passed, including a static UI check confirming the DBA form performs no API call. Syntax checks and `git diff --check` passed.

## Remaining work

- EXPLAIN templates are not executed and no plan output is produced without a database. This is static screening, not a SQL parser or a proof that a SELECT is harmless.
- Real dialect syntax, schema-aware analysis, and representative DBA answer quality remain unverified. Original PATCH-038 is next; original numbering is unchanged.

# PATCH-031 — clearer multilingual coding assistance

## Completed

- Moved the system prompt into `lib/prompts.mjs` so code-mode behavior can be checked without starting the server.
- Updated code mode to answer in the user's language, including natural Egyptian Arabic; state material assumptions; explain the key steps; ask for missing framework/version/database details; and avoid inventing APIs or schemas.
- Made code mode distinguish examples from verified execution, require evidence before claiming a command or database was run, flag untested samples, prefer read-only SQL inspection, and call out backup/rollback and confirmation needs for production writes or migrations.
- Added a reminder to use placeholders and never request or repeat secrets. Chat and vision prompts remain unchanged.

## Verification

- JavaScript syntax checks passed for `server.mjs`, `lib/prompts.mjs`, and `test/prompts.test.mjs`.
- Full Node suite: 77/77 passed using `node --test` over the repository's `test/*.test.mjs` files. `npm test` could not run because `npm` is not available in this shell; the configured Node test files were executed directly instead.
- Five prompt regression checks cover language, assumptions/explanations, truthful execution claims, safe production SQL, and unchanged chat/vision prompts.

## Remaining work

- These tests verify prompt instructions, not model answer quality. Arabic/English coding examples still need evaluation against the actual local model on the owner's Lenovo laptop.
- This patch does not add code execution or database connectivity. Execution remains approval-gated and Docker-dependent; the user's 3D editing priority remains active.
- Original PATCH-032 is next. Original numbering is unchanged.

# PATCH-035 — verify the Python Docker execution plan

## Completed

- Strengthened the Python sandbox regression test to require the same offline, read-only, capability-dropped, non-root, resource-limited Docker settings as JavaScript.
- Verified Python runs with `-I -S` and receives the submitted source as one `-c` argument, without a shell or stdin source channel. The plan also carries the seven-second timeout and bounded output buffer.

## Verification

- Full Node suite passed 83/83 using direct `node --test`.
- Syntax checks and `git diff --check` passed.

## Remaining work

- Docker is not installed in the current shell. The test verifies planned arguments only; it does not prove Python container isolation, timeout enforcement, or actual output behavior.
- Original PATCH-036 is next. Original numbering is unchanged.

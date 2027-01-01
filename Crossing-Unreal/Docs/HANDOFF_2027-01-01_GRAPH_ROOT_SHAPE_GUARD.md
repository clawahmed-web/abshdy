# Crossing handoff — ChapterGraph root shape guard

- Scope limited to `Crossing-Unreal/Tools/` plus this handoff and `Crossing-Unreal/PROGRESS.md`.
- `validate(graph, world)` now fails closed when the JSON root is not an object.
- Added a CLI regression for a JSON array root: exit 1, no stdout, concise stderr, no traceback.
- Source SHA: `3f3e8ab615e83855bfdf4bcc0de4b08dcd7d8f40`.
- Test SHA: `f3200b5a42ae0e29aec7b812af7c6df137a2596d`.
- No local full checkout execution or nested GitHub Actions evidence is available in this run. Unreal compile/PIE and playable demo are not claimed.
- No narrative, dialogue, chapter events or assets were authored or changed.
- Next: run the focused CLI test and full Tools unittest suite; then continue the visual Opening Demo work when Unreal/assets are available.

# Graph validation checkpoint — 2026-12-29

This is a tooling checkpoint, not a narrative or playable-content milestone.

- Validator: `Tools/validate_chapter_graph.py`
- Tests: `Tests/test_chapter_graph_validator.py`
- Target data: existing `Design/ChapterGraph.json`
- Validation scope: JSON structure, unique node/choice identifiers, chapter range, target references, ending labels, terminal endings, and reachability.
- No dialogue, scenes, events, characters, or story outcomes were added or rewritten.
- No Unreal build, PIE session, map asset, rigged character, EXE or APK was produced or verified.

**Required next action:** execute the Python unit tests and validator on the exact PR head SHA. Then inspect `Design/CampaignOpening.json`, `Design/DimensionCampaign.json`, and `Docs/OPENING_DEMO.md` before implementing the approved farm/canal opening. Do not treat the old market `ChapterGraph.json` as the canonical Campaign V2 opening.

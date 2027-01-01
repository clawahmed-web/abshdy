# Crossing handoff — invalid Unicode input guard

Branch: `work/crossing-utf8-surrogate-guard-20270101`.

Change: `parse_campaign_json` now performs strict UTF-8 encoding before checking the 1,000,000-byte input budget. Unpaired surrogate text is rejected with `CampaignJsonEncodingError`, a stable `ValueError` subtype. The CLI reports the exception class without dumping user data.

Regression: `test_unpaired_surrogate_text_is_rejected_as_invalid_unicode`.

No campaign graph, dialogue, world or narrative content changed. Await exact-head Actions validation. Unreal Engine compile/PIE and playable Opening Demo remain unverified. Next: verify CI, then continue data/tooling and visual asset/map preflight; do not write story scenes or dialogue.

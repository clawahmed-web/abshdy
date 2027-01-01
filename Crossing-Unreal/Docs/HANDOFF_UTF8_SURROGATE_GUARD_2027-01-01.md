# Crossing handoff — invalid Unicode input guard

Branch: `work/crossing-utf8-surrogate-guard-20270101`.

Implementation commit: `c462d9329653799d51a8b482d5edcc8a48025f24`.
Regression-test commit: `343cbf78ea5896d5e722b4695e4380b2b5759e61`.
Progress update commit: `2fe94ce02181ed6182f97321e2c90907a2e72f23`.

`parse_campaign_json` performs strict UTF-8 encoding before checking the 1,000,000-byte budget. Unpaired surrogate text raises `CampaignJsonEncodingError`, a stable `ValueError` subtype. The CLI reports only the exception class. No campaign graph, dialogue, world or narrative content changed.

PR #71 is draft and stacked on PR #70. No Actions run was observed for this PR head during this cycle; local git clone/test execution was blocked by unavailable DNS/network in the execution container. No Unreal compile/PIE or playable Opening Demo is claimed. Resume by running `PYTHONPATH=Tools python -m unittest discover -s Tools/tests -p 'test_campaign_opening_validation.py'` from `Crossing-Unreal/`, then continue Opening Demo asset/map preflight without writing narrative content.
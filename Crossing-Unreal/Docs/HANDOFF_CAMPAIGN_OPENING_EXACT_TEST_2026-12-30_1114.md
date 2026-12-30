# Campaign Opening validator exact-source run — 2026-12-30 11:14 Africa/Cairo

## Inputs fetched from the active PR #62 head
- Branch: `work/crossing-campaign-opening-validator-20261230`
- Head before this handoff: `d5af83edde7fc0e65d1b0e8876560b731b6f2af2`
- Validator blob: `af2ee79c8a9b604023230f6094636a6bcbd60125`
- Test blob: `9366cc4e4376a1989f24372b6195b938db56439c`
- Owner-authored campaign data blob: `09882a646fb2f212d5be516105832f86a6011291`

## Execution
The exact fetched validator, test module and `Design/CampaignOpening.json` contents were placed in an isolated temporary directory. The first test invocation omitted the `Tools` import root and failed with `ModuleNotFoundError`; it was corrected by setting `PYTHONPATH=Tools`.

Corrected command:
`PYTHONPATH=Tools python -m unittest discover -s Tools/tests -p test_campaign_opening_validation.py -v`

Result: **7 tests passed**.

Additional checks:
- `python Tools/validate_campaign_opening.py Design/CampaignOpening.json` — PASS; 12 nodes valid.
- `python -m py_compile Tools/validate_campaign_opening.py Tools/tests/test_campaign_opening_validation.py` — PASS.

The temporary fixture was populated from the exact fetched Git blob contents listed above. This is source-level execution in the available Python 3.13 environment, not a full repository checkout, not GitHub Actions, and not Unreal acceptance.

## Not claimed
No UE5.9 compile, map generation, PIE, playable Opening Demo, EXE or APK. No narrative data was edited or generated. The next gate is a repository-checkout/CI run on the resulting PR head, followed by Windows Unreal preflight.

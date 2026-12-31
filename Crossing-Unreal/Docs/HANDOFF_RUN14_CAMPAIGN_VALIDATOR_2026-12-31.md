# Crossing Run 14 — Campaign V2 validator

## Scope and source
Only files under Crossing-Unreal/. CampaignOpening.json remains owner-authored and unchanged.
Validator: Tools/validate_campaign_opening.py
Test file: Tools/tests/test_campaign_opening_validation.py

## Change
Added two regression cases:
- non-object node entries are rejected;
- empty choices objects are rejected.

Commit containing the two tests: 389447044283d958b88370ee049bb8c56d1a2a50.

## Verification
Fetched the validator, test module and CampaignOpening.json from the PR #62 candidate branch, reproduced those exact source/data files in an isolated Python 3.13 temporary workspace, and ran the committed seven cases plus the two new cases: 9 tests passed, 0 failures, 0 errors. The CLI also accepted the 12-node CampaignOpening.json.
This is an isolated local Python execution of fetched source/data, not a checkout test and not GitHub Actions. PowerShell 5.1/7 wrapper, Unreal compile, map creation, PIE and visual acceptance remain untested.

## Resume
1. Run the committed PowerShell wrapper on Windows PowerShell 5.1 and PowerShell 7.
2. Check the OpeningDemo prerequisite audit.
3. Continue saved-map and replaceable human character integration only when UE5.9 is available.
4. Preserve Campaign V2 and do not author story/dialogue content.
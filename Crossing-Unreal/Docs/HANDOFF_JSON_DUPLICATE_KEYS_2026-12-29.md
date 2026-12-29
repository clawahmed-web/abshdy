# Crossing JSON duplicate-key guard handoff — 2026-12-29

Branch: `work/crossing-json-duplicate-key-guard-20261229`
Base: `d8894a675acb3eefcf11d50e33cdfaec52fd6bf2`
Validator commit: `59476f3233a767a1431bd2a5816071fc6f8666de`
Test commit: `c07ff4daccb299263a9ee8245a70d44ed08e7740`

## Delivered
- CampaignOpening JSON loading now uses an object-pairs hook that rejects duplicate keys instead of silently accepting the last value.
- Added a deterministic regression that feeds duplicate JSON keys through the same `json.loads(..., object_pairs_hook=...)` path used by the CLI.
- Changes remain entirely under `Crossing-Unreal/`; no campaign story content was changed.

## Verification boundary
Source and test were committed through GitHub. Python was not available in this connector operation, and no exact-head workflow is configured/reported for this branch. The new test is NOT RUN. No UE5.9 compile, PIE, saved map, assets or playable Opening Demo is claimed.

## Resume
At repository root run:
`python -m unittest discover -s Crossing-Unreal/Tools/tests`
Then:
`python Crossing-Unreal/Tools/Validate-CampaignOpening.py Crossing-Unreal/Design/CampaignOpening.json`
Record exit codes and exact HEAD. Keep user-authored CampaignOpening content unchanged.

## Bounded input follow-up — 2026-12-29

- Added a 1 MiB maximum input size check before reading/parsing CampaignOpening JSON.
- Added a regression test that creates an oversized temporary fixture and expects a ValueError before JSON parsing.
- Validator commit: 5b8aba9713a79dc12963c968b675b49948ee1104
- Test commit: 08dd1f0f84630b5ba94319dececb9adb301f8cb6
- The previous 13-test exact-blob Python validation predates this follow-up. The new test has not yet been run.
- No Unreal compile, PIE, saved map, rigged human asset or playable Opening Demo is claimed.
- Resume: run the complete Crossing-Unreal Tools unittest suite and CampaignOpening validator on this exact head; preserve owner-authored campaign data.

 
## Isolated regression execution — 2026-12-29

- Reconstructed the fetched validator and duplicate-key test module in an isolated Python 3.13 workspace and executed the updated regression module.
- Result: 5 tests passed, 0 failures, 0 errors, exit code 0.
- This is a local isolated execution of the retrieved source/test content, not a GitHub Actions run or full repository suite.
- The prior 13-test run covers the earlier module state; this 5-test run specifically includes the new oversized-input case.
- Exact branch head after the progress/handoff commits: b077ca3f5c359fe918c2400676b29b2f55bb7155.

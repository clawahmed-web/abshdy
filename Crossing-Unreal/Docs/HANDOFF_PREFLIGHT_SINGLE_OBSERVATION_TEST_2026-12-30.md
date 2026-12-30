# OpeningDemo preflight single-observation regression — 2026-12-30

Branch: `work/crossing-preflight-single-observation-test-20261230`
Parent: `e9f06231e98ae6d23bdbdb6a175a5e3d9e5d408f` (PR #59 head).

## Change
Added `Tools/tests/test_opening_map_cli_observation.py`. It replaces the audit function with a deterministic snapshot and verifies the CLI calls it exactly once, emits that same snapshot, and returns the matching exit code.

## Exact-head verification
The regression now parses stdout as JSON and compares the complete emitted object with the single mocked audit snapshot, in addition to asserting one audit call and the fail-closed exit code. Source commit: `53cfefa7ca838f565109b85f5b93d60c1ece113e`. No matching pull_request workflow run or status check has been observed for this commit; the test remains unexecuted and unverified. Do not infer success from the absence of a workflow.

## Resume
Run `python -m unittest discover -s Crossing-Unreal/Tools/tests` from the repository root with the tool import path configured. Then run the read-only preflight on the intended Windows UE5.9 host. Only proceed to map creation when all real prerequisites are present. Validate the resulting map, PlayerStart, GameMode and PIE before claiming a playable demo.

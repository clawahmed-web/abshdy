# OpeningDemo preflight single-observation regression — 2026-12-30

Branch: `work/crossing-preflight-single-observation-test-20261230`
Parent: `e9f06231e98ae6d23bdbdb6a175a5e3d9e5d408f` (PR #59 head).

## Change
Added `Tools/tests/test_opening_map_cli_observation.py`. It replaces the audit function with a deterministic snapshot and verifies the CLI calls it exactly once, emits that same snapshot, and returns the matching exit code.

## Exact-head verification
The exact candidate commit `b6a138c8840bad3ed4cac26328864d09ac7e9623` was queried for pull_request workflow runs and combined status checks. GitHub returned no matching workflow runs and no status checks. The test therefore remains unexecuted and unverified. Do not infer success from the absence of a workflow.

## Resume
Run `python -m unittest discover -s Crossing-Unreal/Tools/tests` from the repository root with the tool import path configured. Then run the read-only preflight on the intended Windows UE5.9 host. Only proceed to map creation when all real prerequisites are present. Validate the resulting map, PlayerStart, GameMode and PIE before claiming a playable demo.

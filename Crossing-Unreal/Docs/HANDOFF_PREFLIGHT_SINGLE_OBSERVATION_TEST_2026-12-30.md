# OpeningDemo preflight single-observation regression — 2026-12-30

Branch: `work/crossing-preflight-single-observation-test-20261230`

Parent: `e9f06231e98ae6d23bdbdb6a175a5e3d9e5d408f` (PR #59 head).

## Change
Added `Tools/tests/test_opening_map_cli_observation.py`. It replaces the audit function with a deterministic snapshot and verifies the CLI calls it exactly once, emits that same snapshot, and returns the matching exit code. This guards against future reintroduction of a second filesystem observation.

## Verification boundary
The test is committed but has not been executed in this connector run. No Python/PowerShell/Unreal execution, map generation, PIE, visual acceptance, or packaging is claimed. Existing preflight tests remain relevant; run both test modules together on this exact branch head.

## Resume
Run `python -m unittest discover -s Crossing-Unreal/Tools/tests` from the repository root with import path configured for the tool directory, then run the read-only preflight on the intended Windows UE5.9 host. Only proceed to `Create-OpeningMap.ps1` when all real prerequisites are present. Validate the resulting map, PlayerStart, GameMode and PIE before claiming a playable demo.

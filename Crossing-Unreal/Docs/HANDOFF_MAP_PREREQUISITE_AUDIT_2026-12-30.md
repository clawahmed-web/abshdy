# OpeningDemo map prerequisite audit — 2026-12-30

Branch: `work/crossing-map-contract-preflight-20261230`

## Change
The read-only preflight checks the project descriptor, map creation script, UnrealEditor, UnrealEditor-Cmd and Build.bat. It reports readiness only; it does not launch Unreal, create a map, modify project files or claim visual acceptance.

The CLI now evaluates `audit()` once and reuses the result for both JSON output and its exit code, avoiding a second filesystem observation that could disagree with the printed report if files change between calls.

## Verification boundary
- Existing tests cover missing prerequisites, complete synthetic prerequisites and missing project inputs.
- The single-evaluation correction has not been executed in this environment.
- No exact-head CI run is available for this branch.
- No Unreal build, PowerShell execution, map creation, PIE, visual acceptance or packaging is claimed.

## Resume
Run the Python tests on the exact branch head. Then run this audit on the intended Windows UE5.9 workstation. Run `Create-OpeningMap.ps1` only after all prerequisites are present. Validate the generated map, PlayerStart and GameMode in Unreal before any playable-demo claim.

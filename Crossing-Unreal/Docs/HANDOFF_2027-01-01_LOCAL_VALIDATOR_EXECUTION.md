# Crossing validator local execution handoff — 2027-01-01

## Scope
All work in this checkpoint is confined to `Crossing-Unreal/`. No campaign, dialogue, choice, location, or narrative content is changed.

## Current state
- Validator source contains strict duplicate-key JSON loading.
- World location extraction uses the ordinary parenthesized identifier form.
- The regression test asserts 69 planned locations.
- The nested workflow at `Crossing-Unreal/.github/workflows/validator-tests.yml` is not discoverable by GitHub Actions because Actions discovers workflow files from the repository-root `.github/workflows/`. Moving it to the repository root would violate the explicit folder-only scope, so no CI pass is claimed.

## Exact resume commands
Run from the repository root:
```powershell
python -m unittest Crossing-Unreal/Tools/test_validate_story_world_json.py -v
python Crossing-Unreal/Tools/validate_story_world.py
```

If module discovery fails due to import path, run from `Crossing-Unreal/Tools`:
```powershell
python -m unittest test_validate_story_world_json.py -v
python validate_story_world.py
```

## Acceptance
- Duplicate root and nested JSON keys are rejected.
- Unique-key JSON is accepted.
- Existing user-authored graph validates without mutation.
- `planned_locations` equals 69.
- Record stdout, exit codes, and exact tested SHA in the next handoff.

## Not claimed
No Python test execution, GitHub Actions execution, Unreal 5.9 build, PIE session, map generation, EXE/APK, or playable Opening Demo is claimed by this checkpoint.

# Crossing validator execution gate — 2027-01-01

Current branch HEAD before this handoff: `0df153120e807a3aeb0bf6caac7fc1f637177d07`.
PR: #78, base `work/crossing-validator-handoff-20270101`.

The location-regex correction and the regression assertion for 69 planned locations are committed, but their tests/CLI have not been executed on the current HEAD.

Important CI finding: `Crossing-Unreal/.github/workflows/validator-tests.yml` is nested under the game folder. GitHub Actions discovers workflow definitions only from the repository-root `.github/workflows/` directory, so this nested file is not a runnable workflow. Moving it to the repository root would violate the user's explicit Crossing-Unreal-only change boundary. Do not claim CI based on this file.

Exact local verification commands from repository root:
```powershell
python -m unittest Crossing-Unreal/Tools/test_validate_story_world_json.py -v
python Crossing-Unreal/Tools/validate_story_world.py
```
Acceptance requires the unit test to pass and CLI output to report 69 planned locations, with the committed ChapterGraph and WORLD_PLAN inputs. Record the exact tested SHA and output. No Unreal 5.9 build, PIE, saved map, EXE, APK or playable demo is claimed.

Resume from `0df153120e807a3aeb0bf6caac7fc1f637177d07`: run the two commands above in an environment with Python. Keep all changes inside `Crossing-Unreal/`; do not add a repository-root workflow unless the user changes that scope constraint. Do not author story scenes, dialogue or choices.

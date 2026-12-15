# Opening environmental interaction (partial P046/P047/P048/P050/P091)

Optional generated rune garden in the existing farm/canal cell: three labelled fantasy runes, a clue, a small enclosure with a movable door, and a supply chest with separate lid. Interact near an object with E, gamepad X outside an active arena, or the contextual HUD button. Nearest eligible object within 140 cm with clear line of sight is selected; menus, traversal, cinematics and active arena disable interaction. Rune sequence progress survives checkpoints; an incorrect rune restarts the sequence. Completing the puzzle permits the optional garden door to open. Door remains open; its collision and navigation relevance are disabled and the visible mesh is raised. The chest lid changes pose when collected, and awards a one-time supply keepsake and up to 20 hunger reduction. An optional relic in the existing desert cell is hidden after collection and gives up to 15 energy; both keepsakes appear in Inventory summary. Existing item masks, legacy market interaction and story decisions are unchanged. No new dimension or chapter.

Checkpoint V9 appends a four-character environmental field (rune progress, door-open, chest-collected, relic-collected); V1–V8 are read with empty environmental state. Parser validates the new field, rejects impossible states, and restores geometry on save/restore/new game. Environmental rewards are saved using the existing checkpoint mechanism; a failed filesystem write is reported using existing save status.

## Actual regression

```
g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningEnvironment.cpp -o environment-test
./environment-test
```

Actual local result: PASS: 448 save states, 882 valid-state interactions, sequence and malformed-data checks. Fixed a misleading-indentation warning before passing the strict compiler run. Git blob hashes of the uploaded policy and test matched the locally compiled files. Source integration, checkpoint parsing branches and HUD wiring were inspected. These tests do not compile Unreal or exercise actual file I/O.

## UE5.9 acceptance still required

Compile and exercise both routes in OpeningDemo. Confirm rune prompts, collision/visibility queries, puzzle reset, door clearance, lid pose, reachability and relic visibility, one-time rewards, touch/gamepad input and HUD layout. Test previous checkpoints V1–V8, V9 restore, F9 and new game, cell unload/reload and dynamic navmesh updates. These are provisional generated greybox meshes and interactions; there are no authored art assets or animated door/chest sequences, no UE runtime verification and no packaged build.

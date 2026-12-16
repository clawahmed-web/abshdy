# Opening abilities and optional trials — P066/P067 (partial)

This prototype implements the provisional D01 CityInfluence proposal from Design/DimensionCampaign.json, not powers for the other dimensions. It unlocks after the canal crossing. No new canonical decisions, chapters, abilities for deferred dimensions or ending branches are added.

- Energy starts at 100. Q/right shoulder or the Power hitbox activates Influence for 8–14 seconds, costing 30/25/20 energy according to rank. It cannot stack. After the active window, energy regenerates at 5 points per active gameplay second up to 100.
- T/left shoulder or Trial starts an optional objective-reach challenge when Khaled is more than 2.6 m and at most 14 m from the current objective in the desert, city entry, prison or court. Reach within 2.6 m before 12 seconds expire (16 if Influence is active when starting). Failure can be retried. Success is once per eligible stage, restores up to 25 energy and increases rank by one. The maximum attainable rank in the current route graph is 4 (city/court route); the prison route can reach 3.
- In CityEntry, active Influence or a completed city trial changes guard reaction to Trusted and displays recognition feedback. This is an encounter reaction, not a change to the base relationship score or a new story branch. Arrest remains unchanged.
- Map, settings, menus and cinematics pause activity timers; stage transitions, restore and fall recovery cancel in-progress activities. Existing legacy character practice/reveal handlers are bypassed only in opening mode to prevent duplicate effects.
- Checkpoint v6 stores the route, dialogue memory, world time, completed trial mask and integer energy. Prior versions v1–v5 migrate with 100 energy and no completed trials. Active timers are session-only. Energy is saved on ability use, completion and normal checkpoints; regeneration between checkpoints is not saved until the next checkpoint. New Game clears rewards. Route-inconsistent masks and out-of-range energy are rejected.

## Actual independent regression

`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningAbilities.cpp -o abilities-test && ./abilities-test`

Executed successfully: 23,072 stage/mask/energy combinations plus targeted assertions for unlocks, rank/cost, reward mask, branch isolation, challenge success/failure, guard recognition and capped recovery. The uploaded header and test Git blob hashes matched the locally compiled files. UE source wiring was inspected; no engine compilation or actual save I/O was tested.

## UE5.9 acceptance pending

Verify Q/T and gamepad/hitboxes, no duplicate legacy actions, energy and rank display, timer pause/resume, actual NPC reaction, both routes and save migration, including F9 and New Game. Check HUD overlap on narrow displays. Tune the provisional durations, costs and challenge distance after playtesting. No real ability VFX, combat, new narrative assets or fully accepted patch claimed.

## Activity timing refinement P066–P068
Preserve the fraction of a gameplay frame after Influence expires for energy recovery instead of dropping that time. Invalid/nonfinite delta is ignored; recovery accumulation is bounded for extreme frame gaps. Paused activity gates and provisional balance unchanged. Local g++ C++17 strict build and execution passed 32,361 frame/timer combinations plus a NaN delta check. Runtime integration not compiled in UE. No new story or power added.

# Opening needs and delayed consequences (P055/P068/P091, partial)

The opening GameMode now has four bounded fictional needs (0–100): hunger, fatigue, stress and restroom need. It owns a persistent count of actual dimension transitions and a one-time water decision with a pending consequence. This is separate from the existing legacy/general UCrossingNarrative graph; it does not automatically transfer opening state into future unimplemented maps.

- N / D-pad Down / Needs button opens the needs overlay. D / A or Water records drinking once in the farm or canal. It reduces stress by 5 and schedules +65 restroom need after two actual dimension transitions. Same-dimension scenes and dialogue do not count; revisiting a different dimension counts. R / Y or Rest reduces fatigue by up to 20 and stress by up to 15, at the cost of +3 hunger, when fatigue or stress is at least 15. Esc / B closes the panel.
- Hunger and fatigue increase by 3 and 2 points per game hour during active gameplay; the world clock and needs pause during menus, map/history/needs and cinematics. Crossing raises stress by 12, arrest by 20, an earlier traveller question reduces stress on city entry by 8, and the Yamen listening promise reduces stress by 5. If hunger/fatigue/stress reaches 75 or restroom need reaches 65, ability energy recovery falls from 5 to 2 points per gameplay second. These are provisional gameplay values, not real physiological thresholds.
- The current opening has only Home -> D01, a single crossing. The second crossing and restroom consequence are tested in standalone simulation, but cannot occur in the current playable route. The water decision is visible in decision history and remains pending in the checkpoint. No food inventory, toilet interaction, animation, or new dimension is added.
- Checkpoint v7 stores the needs state along with existing v6 fields. v1–v6 migrate to default needs and infer 0/1 crossings from the stage; no drink decision is fabricated. Restore validates the state against the current opening route. Loading does not advance the crossing counter. New Game resets it. Drink/rest and existing checkpoints save; passive time progression is saved at the next checkpoint.
- Existing branch choices, legacy narrative and deferred-dimension restrictions are preserved.

## Executed independent regression
From Crossing-Unreal: `g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningNeeds.cpp -o needs-test && ./needs-test`

Actual output: PASS: 8000 crossing sequences; 15972 opening save roundtrips; targeted checks passed. Roundtrips test the standalone needs codec, not the UE filesystem. Tested header and test Git blob hashes verified against uploaded versions. Includes same-dimension and revisit sequences, delayed triggering, malformed data, migration defaults, rest, time progression and energy-recovery thresholds.

## Pending UE acceptance
Compile UE5.9; exercise water on farm/canal, both branches, N/D-pad/click, pause and resume, F9, New Game, migration of old checkpoints, stress/energy feedback and HUD layout. Integrate with future campaign transitions and add authored recovery interactions before accepting cross-dimension gameplay. No actual UE build, new dimension, food/restroom assets, or full patch acceptance claimed.

# Opening action gameplay — prototype (partial)

The opening now contains an optional real-time 3D training arena in the desert, using an animated non-colliding fantasy orb target generated with the existing greybox tools. The arena is separate from the earlier turn-based training in Inventory. It never damages the story NPCs and does not change route choices.

- Approach the arena sign and press B / gamepad Y or Start. V / X attacks the nearby virtual target; G / right trigger guards temporarily; X keyboard / B gamepad dodges with a short swept movement. The HUD reports training HP, target HP and pulse time. The target moves and enlarges before its periodic virtual pulse. Attack cooldown, guard and dodge windows, win/lose and retry are handled by the standalone policy. Leaving the arena radius resets the encounter. Training HP is separate from narrative needs. Winning awards the existing training medal once; prior medal ownership is preserved. No weapon or humanoid combat animation is included.
- The farm/canal cell now includes two authored traversal markers: a low vault obstacle and a raised ledge. Approach the matching marker and press H / gamepad Y or Climb/Vault on the HUD. The character follows a bounded eased path using swept movement; blocking hits terminate traversal. The character's normal movement is suppressed while traversing and falling mode is restored on finish/cancel. Menus, transitions, checkpoint restore and fall recovery cancel traversal. Ordinary jumping and the earlier platform trial remain. This is authored-point traversal, not a generalized climbing system.
- Two optional secret alcoves are generated within existing farm and desert cells. Approach to discover; their discovery flags persist in the existing v8 inventory found mask. Prior checkpoint versions and the old five landmark bits remain valid. No new dimension, inventory item or story branch is created. Secrets are not revealed on the normal map; exploration count is shown on the HUD.

## Executed standalone verification

From Crossing-Unreal:
```
g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningAction.cpp -o action-test && ./action-test
g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningSecrets.cpp -o secrets-test && ./secrets-test
```

Actual local execution passed 168 arena cases, 2,002 traversal interpolation samples, 1,536 secret discovery/codec cases, and targeted assertions. Git blob hashes of all four tested files match uploaded content. Source wiring inspected.

## UE acceptance pending

Compile on UE5.9; verify orb rendering and pulse, input, range and dodge collision, arena exit/reset, save/load, both authored traversal markers, interruption on obstacles and menus, the two secrets and existing landmark/parkour trials. Test narrow viewport HUD overlap and touch/gamepad interaction. No engine runtime, rigged enemy, navigation/AI combat system, generalized surface detection, authored animations, or packaged build verified. All balance/geometry/control choices are provisional.

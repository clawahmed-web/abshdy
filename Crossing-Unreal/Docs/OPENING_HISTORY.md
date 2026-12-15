# Opening decision history — P055/P069/P070 (partial)

The existing opening has twelve stage nodes and eleven directed edges. CrossingOpeningHistory.h is now the single source for main choice transitions, canonical checkpoint route generation and decision graph display. All twelve previous route strings are unchanged; terminal stages retain the existing restart action. Checkpoint v6 is unchanged. No new branch, dimension or ending is introduced.

Open the log with J, Gamepad Special Left (Back/View) or the Log HUD button. The decision overlay shares the map's input lock and world-clock pause. Click a visited node or use Left/Right or D-pad to review the recorded choice and optional actions at that stage. The current node is gold, visited nodes green, available graph choices blue, unchosen sibling branches gray, and deeper undiscovered branches hidden. Labels of unvisited nodes are not revealed. Available describes graph adjacency, not satisfaction of the gameplay proximity gate.

History is reconstructed from the persisted canonical stage route, dialogue memory and challenge completion mask. It survives F9/Continue and clears on New Game. Optional dialogue and trial evidence is grouped by stage; exact timestamps, ordering within a stage, failed attempts, and prior runs are not recorded. This is read-only review, not a rollback or alternate-branch replay.

## Delayed consequences
Provisional encounter rules combine earlier recorded choices with completed trials:
- Personal introduction plus city trial changes the court/royal recognition feedback and the king's NPC reaction to Trusted.
- Promise to listen to Yamen plus prison trial changes the Yamen NPC reaction and feedback at either existing prison-route endpoint.

These rules do not override route gates, base relationship scores or the existing endings.

## Verification
From Crossing-Unreal:
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningHistory.cpp -o history-test && ./history-test`

Actually compiled and executed locally: 196 node status cases, 3,072 consequence combinations, eleven graph edges, twelve prior route strings. Tested header and test blob hashes matched uploaded source. Static integration inspection passed.

UE5.9 acceptance pending: compile and check both branches, terminal restart, old save load, J/Back/click/D-pad navigation, modal input recovery, layout on Android, optional evidence and physical NPC reactions. No engine runtime or filesystem save roundtrip, rollback replay, new content assets or full patch acceptance claimed.

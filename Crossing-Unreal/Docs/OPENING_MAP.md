# Opening map and waypoints (P084, partial)

The opening HUD now includes a player-centered schematic minimap, a full-screen region map, and optional waypoint guidance. Six landmark coordinates correspond to the existing greybox cells: Farm, Canal, Desert, City gate, Royal court, Prison. This is a diagram of the current cells, not a surveyed terrain map or a new level asset.

Open/close with M or the clickable Map button/minimap. Green marks Khaled and his heading, gold marks the current objective, blue marks discovered areas, gray marks undiscovered areas, and purple marks the selected waypoint. In the full map, select the current region or active objective to set a waypoint (select the same waypoint again to clear it); other regions are informational. The HUD displays its planar distance and approximate direction. Main story choices still control travel; no fast travel or new route is introduced.

Discovery is derived from the saved canonical stage route. Palace and prison branches remain mutually exclusive. Checkpoint v5 is unchanged; loading reconstructs discovered regions, while the manual pin is session-only and cleared on load and stage transitions. Opening the map pauses world time and blocks movement/look and story choices; closing it restores input. The map cannot open during the startup menu or a cinematic.

## Standalone verification
From Crossing-Unreal:
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningMap.cpp -o map-test && ./map-test`

Actual local execution passed 112 route/region pairs, 18,361 projection samples, and additional branch and pin assertions. Tested header/test blob hashes verified against the branch.

## UE5.9 acceptance pending
Open OpeningDemo and verify the map, live pawn heading, objective markers, touch/click controls, waypoint direction, input recovery and F9 load. Test small screen layouts (the Canvas HUD may clip or overlap at narrow resolutions), both palace/prison routes, and cinematics. Verify the map only displays existing cells. No UE build, map asset, navmesh, automatic routing, or cross-region fast travel is claimed.

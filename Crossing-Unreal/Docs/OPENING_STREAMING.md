# Opening scene residency and device profiles — P085–P088 (partial)

## Implementation
The generated opening greybox now constructs one resident cell instead of constructing all four at startup:
- Farm/canal (stages 0, 1, 3)
- Desert/city gate (2, 4, 5)
- Palace (7, 8, 9)
- Prison (6, 10, 11)

Cross-cell travel builds the destination floor, geometry, NPCs, signs and local fill lights before teleporting Khaled. Required actor/mesh creation failure or teleport failure destroys the newly built destination actors and keeps the source cell. On successful teleport, the previous voice is stopped, old cell actors are destroyed and their tracked references are removed. Same-cell transitions do not rebuild. Authored world actors are not unloaded. Shared fallback sunlight, sky and fog remain resident. Normal UE garbage collection reclaims eligible objects; destruction does not guarantee immediate RAM or VRAM release. These are synchronous actor-generated cells, not ULevelStreaming/World Partition packages. No new map asset is provided.

Checkpoint v5 is unchanged: New Game loads the farm, Continue/F9 derives the cell from the saved stage, and fall recovery uses the current cell. Existing story branches, map discovery and camera sequence logic are preserved.

## Device tuning (starting targets, not benchmark results)
DefaultDeviceProfiles.ini preserves Android low/mid profiles and adds project-wide packaged Windows defaults.

| Profile | FPS cap | Texture streaming pool | Scalability |
|---|---:|---:|---|
| Windows | 60 | 1536 MB | 2 for view, shadows, post-process, effects |
| Android Low | 30 | 256 MB | reduced view, post-process and effects; existing low shadows |
| Android Mid | 30 | 512 MB | 1 for view, shadows, post-process, effects |

The texture pool is not total VRAM. Actual device profile selection and CVar priorities must be checked on target hardware. Android opening rain is capped at 20 screen-space streaks (10 in reduced detail); desktop retains 48/20. The HUD exposes resident cell index, tracked actor count, and sampled process physical RAM (not GPU memory); a zero value may indicate unavailable sampling or the initial interval. Runtime tuning remains provisional.

## Verification
From Crossing-Unreal:
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningStreaming.cpp -o streaming-test && ./streaming-test`

Actual container execution passed 196 stage-transition pairs and nine targeted policy assertions. Both tested Git blobs matched the uploaded source. Static integration and config inspection passed.

UE5.9 acceptance remains pending:
1. Compile and launch OpeningDemo; verify one farm cell at startup.
2. Follow both palace and prison routes, including F9 and New Game. Verify destination floors exist, actors/voice are removed, cinematics/input still recover and old cells do not accumulate.
3. Exercise failure/rollback with a deliberately blocked teleport in a local test copy.
4. Compare stat unit, stat streaming, stat memory, actor counts and repeated-transition RAM on the target PC and Android package. Measure loading hitches and GC. Confirm actual selected device profile and effective CVars.
5. Verify Windows first, then Android. No EXE/APK or runtime FPS/RAM benchmark has been produced.

No full patch acceptance is claimed.

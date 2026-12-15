# Opening civilian navigation and animation (P028/P042/P044/P045, partial)

The opening NPCs (Traveller, GuardWest, GuardEast, King and Yamen) retain the existing story roles, schedule, social reactions and local authored goals. This batch adds civilian-only movement/interaction support, not enemy pursuit or combat coordination. ACrossingNPC is now an APawn with automatic AI possession disabled; existing legacy market patrol logic is retained. The native schedule still works without an authored Behavior Tree.

## Runtime navigation
The NPC attempts navigation projection and synchronous pathfinding with UNavigationSystemV1, caches a short complete path, and follows local waypoints. Paths with more than 16 points, partial paths, or paths outside the existing local zone/height limits are rejected. The existing obstacle query remains active. Requests retry on a bounded timer. If no usable start navigation data is present, the earlier swept local routine remains available. If the start is projected but the destination/path is rejected, the NPC waits and retries. This is local civilian navigation, not crowd avoidance or a full movement-component/path-following implementation.

Generated solid geometry affects navigation; non-solid visual proxies do not. RuntimeGeneration=Dynamic is the project-wide Recast default so spawned and removed cells can update nav data where navigation bounds exist. This may affect other maps that have navigation bounds; verify the legacy market as well. No navmesh asset or bounds volume is included in this commit.

## Behavior Tree hook
In an editor build, create a Behavior Tree (and Blackboard if needed). For a simple civilian routine, use a Sequence with a Wait node, the native Crossing: Civilian hold task, and a further Wait node long enough for the hold to expire. Configure HoldSeconds in the editor. Assign the tree to OpeningCivilianBehavior on a derived opening GameMode and use that GameMode in the opening map. Each spawned opening NPC can create an AIController and call RunBehaviorTree for the supplied asset. If it fails to start, the native routine remains. Controller cleanup is performed on NPC EndPlay. The native task requests a bounded pause and returns success; it does not wait inside the task. No Behavior Tree .uasset is generated or claimed tested.

## Animation and environment
CrossingOpeningAnimInstance now exposes bCivilian, CivilianState (Rest, Routine, Greet, Wait), bUsingNavPath, GroundSpeed, and Idle/Walk states for the NPC Pawn. Existing player animation variables and appearance profile assignment remain. The temporary proxy shows existing walk/greeting gestures and returns toward a neutral pose when gameplay pauses. Use the typed variables in a skeleton-compatible artist-authored Animation Blueprint; no rigged animations are included.

## UE5.9 acceptance (required)
1. Compile the project and open OpeningDemo. Add and size NavMeshBoundsVolume coverage for the generated desert/gate, palace and prison cells relative to the PlayerStart; verify generated navigation using the editor's navigation display. Dynamic generation must occur after the movable floors spawn. Keep legacy map settings in mind.
2. Check both existing story branches, scheduled movement and greetings, blocked/partial routes, local fallback without bounds, modal pause, streaming teardown, and controller cleanup.
3. Assign a compatible Behavior Tree with the native hold task and verify it runs; confirm native routines when the asset is absent. Assign compatible Animation Blueprints and check state transitions and visual quality.
4. Measure navigation rebuild and query cost on target Windows and Android hardware.

## Executed independent regression
From Crossing-Unreal: g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-CivilianPolicy.cpp -o civilian-test && ./civilian-test

Actual output: PASS: 64 civilian states, 84 path acceptance cases, boundary checks. Both local Git blob hashes match uploaded files. Source integration inspected. These are engine-independent policy checks only; no Unreal compiler/editor is available in this environment, so actual NavMesh generation, Behavior Tree execution, animation playback, performance and full acceptance remain pending.

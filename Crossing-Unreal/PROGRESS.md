# Progress — batch 004 (100-patch plan)
Preserve prior batches 001–003. Old 20-area numbering is superseded by Docs/PATCH_PLAN_100.md.
New source work touches 005–008, 023, 051–056, 057–065: native built-in chapter graph, stage bridge, chapter metadata and HUD, 3rd choice. No acceptance claim yet; graph data checks passed independently (24 paths, 5 endings).
Existing source includes project scaffold, controls, camera, skeletal appearance API, relationship/save subsystem and timed challenge. Actual map/assets, runtime travel, save synchronization, Unreal compile, performance, Windows/Android builds still pending.
Verified fully accepted patches: 0/100; no playable level or executable. See Docs/BATCH_004.md. Deferred dimensions remain deferred.
Next: native compile checks, map assembly, character asset integration and scene transitions; do not count graph validation as a UE playtest.

## Batch 005
Source changes for 009, 031, 056, 085, 091: save replay/market synchronization and scene anchor routing. No UE runtime test. 0/100 fully accepted. See Docs/BATCH_005.md.

## Batch 006
011,016,019,021,082 source changes: appearance profile, skeleton guard, LOD, initial walk speed, quick save/load. No UE acceptance tests executed; 0/100 fully accepted. See Docs/BATCH_006.md.

## Batch 007
031,071,072,077,079: scene anchor root and optional node-driven cinematic/audio presentation source. Source/data parity check passed (13 nodes, 17 edges). No actual sequence/audio assets or UE tests; 0/100 fully accepted. See Docs/BATCH_007.md.

## Runtime greybox batch
003: UE5.9 target fixes pushed; user previously compiled locally. Source changes for 004, 012 (temporary locator only), 032, 033, 041 (placeholder silhouettes), 047, 049: automatically construct a gate, market stalls, visible marker and encounter in a world without an authored encounter, following initial player facing. HUD reports range and available interaction. Existing authored encounter takes precedence. No realistic character assets, map package or UE compile/PIE acceptance for these changes. 50-patch batch remains incomplete.

## Batch 010 — connected runtime story sets
Source changes: 026 camera collision settings, 031 scene anchor creation, 034 temporary passage into market, 035 old-house placeholder only, 046/047 interaction range consistency and compass hints, 056 scene transition, 057–060 prototype chapter routing. Adds four temporary sets (Square, OldHouse, Council, Cave), plus CityGate and Market anchors; existing story choices trigger travel. No new realistic assets or authored maps. No engine build or runtime test. Batch of 50 is still incomplete.

## Batch 011 — controllable proxy and camera feedback
Source changes: 012 temporary articulated player proxy (not final human), 021/022 acceleration, jump and sprint gating, 023 gamepad jump and camera reset, 025/027 camera zoom/reset, 028 procedural proxy gait (not skeletal retarget), 069 restart, 082 save/load HUD messages. Project descriptor aligned to UE5.9. No engine acceptance or final art. Batch of 50 remains incomplete.

## Batch 012 — NPC integration and reactions
Source work on 013/014/015/016/019/041/044/049: native profile-driven NPC actors, skeleton compatibility checks, LOD and transform application, runtime proxy reactions on market decisions, role-specific selection highlight, and participant wiring. No real meshes or animation clips supplied, no navigation AI or UE tests. Updated editor documentation for UE5.9. The 50-patch batch remains incomplete.

## Batch 013 — visual differentiation and lighting
Source work for 032–034, 035 (OldHouse only), 073, 074, 086: market canopy colors, stalls with goods, gate trim, differentiated square/house/council/cave props, reusable material palette and fallback directional/skylight only if absent. This remains temporary geometry; material parameter and lighting behavior need UE verification. No authored assets or UE compile. 50-patch batch incomplete.

## Batch 014 — 69 layout records and generation tooling
Source/data advances 031–040, 086, 092, 095: 69 distinct greybox recipes (50 extra), validation and editor generation scripts, Windows build wrapper. JavaScript catalog validation passed; no Python/PowerShell or UE execution. No map packages or final assets produced. Deferred dimensions unchanged. 50-patch acceptance incomplete.

## Batch 015 — choice UI and graphics controls
Source changes for 024 (default joystick configuration only), 052 (mouse hitboxes), 068 (choice cursor), 069 (restart button), 081 (graphics preset hotkey), 083 (larger dialogue and wrapping), 087 (scalability budgets). Source wiring check passed; UE and Android acceptance pending. No 50-patch completion claim.

## Batch 016 — presentation controls
Source work 071/072/076/077/079/081: ambience and gain controls, mute/skip bindings, scene teleport fade, 13-node presentation cue manifest. Cue paths are proposals only, not actual assets. Static manifest coverage and input binding checks passed. UE acceptance and media assets pending; 50-patch batch incomplete.

## Batch 017 — world atlas and on-demand preview geometry
Source work 031/084/085/086: M atlas for all 69 approved locations, post-ending preview travel in fallback world, alternating temporary preview cells. Static catalog/pagination checks passed; UE compile and runtime acceptance pending. Not actual map streaming or finished environments. Deferred locations unchanged; 50-patch batch incomplete.

## Batch 018 — inspectable objects and ambient NPC routines
Source work for 042 (flat waypoint prototype only), 043 (two ambient walkers), 045 (patrol/dwell), 046/047/048 (nearby inspectable objects and prompts). Four inspectable story props with descriptions; no inventory or narrative mutation. No navmesh, realistic animation, engine compilation or acceptance. Deferred dimensions untouched.

## Batch 019 — optional challenges and clue sense
Source work 066/067/068/090: 20-second optional inspection practice, clue reveal and cooldown UI, reset on node changes. Standalone JavaScript route enumeration passed (24 paths, 5 endings); regression cases committed. No plot or save schema changes. UE acceptance pending, 50-patch target incomplete.

## Final 50-patch workstream (051–100) — consolidated partial checkpoint
See Docs/BATCH_051_100.md for all 50 items. Journal/history/relationships, stable save ID migration, ending scene restore, modal guards, observe button, Android settings, release check and build/test wrappers. Standalone JS tests passed native graph parity (13 nodes), 24 route fixtures, five endings and action binding parity. Python/PowerShell and UE scripts not executed here. No 50 accepted patches, no actual build or media assets. Previous BATCH labels are not patch counts.

## Campaign V2 — nonlinear dimensions and deferred consequences
Approved design scope captured in Design/DimensionCampaign.json and opening in Design/CampaignOpening.json. Native choice/state extension adds cross-world history, powers, meter gates, delayed effects and shared replay path. Added UE automation test source for skipped/revisited dimensions and delayed mundane consequence. Legacy prototype remains intact. No UE execution, actual visual assets, demo build or 1000 authored decisions imported in this increment. Prioritize new visual demo next.

## Opening demo slice — first native scene prototype
Added isolated CrossingOpeningGameMode and HUD; farm/canal and desert/city-wall primitive cells, two initial choices, home ending restart, and crossing teleport. No default map change, UE compile/run or real assets. Visual cinematic, realistic humans and remaining opening routes pending. See Docs/OPENING_DEMO.md. Integrated 50-patch workstream remains incomplete.

## Opening demo — integrated continuation checkpoint
Expanded isolated opening source to city entrance, arrest, palace and prison; role proxies, proximity choices, HUD click/touch hitboxes and controller D-pad, restart checkpoints, provisional geometry and lighting. Added editor Python saved-map creation wrapper (not executed). The crime consequence is off-screen; no explicit assault depiction. Full campaign graph integration and real assets pending. No UE acceptance or completed 50-patch batch.

## Patches 021/049/089/090 — opening isolation checkpoint (partial)
Guarded seven legacy character actions in the opening game mode to avoid accidental old-market state mutation and movement lock. Added greybox fall recovery, extended farm floor, explicit directional-light component include. Confirmed both Target files already use V8 and Unreal5_9. JS source checks passed for seven guards and target settings; Python regression script added but not executed. UE compilation and actual input/fall behavior pending. No completed 50-patch batch or new assets.

## P047/P068 — opening objective guidance (partial)
Added projected diamond marker and off-screen direction hint to the opening HUD; terminal stages hide markers. Source wiring checks passed. UE projection and visibility acceptance pending; no assets or completed patches claimed.

## P073/P074, P082/P091 — opening demo lighting and checkpoint menu (partial)
Added local fill lighting and greybox material parameter attempts, scene-entry fall recovery, versioned stage checkpoint file with legacy v1 compatibility, canonical ordered route trail for the current unique-path opening graph, and clickable Continue Game / New Game startup HUD. New Game replaces the checkpoint; F9 restores. Source route/wiring check passed for 12 stage trails and 11 transitions, and both menu actions. This is not a general nonlinear decision journal. UE compilation, visible lighting/materials, HUD hitboxes and filesystem roundtrip remain pending; no completed patch or binary claimed. Next: cache checkpoint validation for HUD and test actual persistence in UE.

## P051/P052/P053/P069/P091 — optional dialogue memory (partial)
Added two optional conversations in the existing desert/prison stages, one-shot memory flags, later dialogue feedback, v3 checkpoint mask validation with v1/v2 migration, new-game reset, and cached checkpoint availability to avoid disk reads every HUD frame. Source wiring checks and a JS model check of 48 stage/mask combinations passed; not a compiled C++ or filesystem test. Sample dialogue wording is provisional; no new canonical branch, audio, general nonlinear decision journal, assets or runtime acceptance claimed. UE compilation, HUD interaction and actual save/load pending.

## P052/P053/P054/P069/P091 — relationship gates (partial)
Opening relationship rules derive traveller and Yamen trust and reputation from the stage and dialogue flags, display them in the HUD, unlock optional introduction and listening-promise dialogue at trust thresholds, and retain decisions in checkpoint v4 (v1-v3 readers retained). Standalone C++17 test compiled with g++ -Wall -Wextra -Werror and passed 192 stage/mask combinations (37 valid, 155 invalid, 6 optional unlock states), score bounds and prerequisite checks. Test source: Tools/Test-OpeningRelationships.cpp; run from project root with g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningRelationships.cpp -o relationship-test && ./relationship-test. Score balance and sample dialogue are provisional. Main story branches unchanged. UE build, HUD and save roundtrip remain pending. No full patch acceptance claimed.

## P055/P056/P068/P090 — derived opening quest journal (partial)
Added current main objective, four optional quest status rules (locked/active/done/missed), and relationship-dependent encounter text. The journal is derived from saved v4 stage/flags, no new save schema. HUD displays objective, side quest counts and encounter feedback. Standalone C++17 test of matching pure headers compiled and executed: 192 stage/mask combinations, 768 quest-status checks and additional event assertions passed. Run g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningQuests.cpp -o quest-test && ./quest-test from Crossing-Unreal. Events currently affect feedback text, not NPC behavior or new story branches. UE compilation, HUD layout and integration acceptance pending; no full patch acceptance or binary claimed.

## P044/P046/P050/P068/P090 — opening NPC reactions (partial)
Added isolated NPC reaction modes for the traveller, guards, king and Yamen. Stage and relationship flags drive nameplate colors, proximity facing, bounded lateral motion and proxy gestures; dormant NPCs stop ticking. Refresh is triggered by decisions and checkpoint restore, not every frame. Legacy market NPC behavior remains on its original code path. Standalone test compiled and executed with g++ -std=c++17 -Wall -Wextra -Werror: 1920 combinations plus eight targeted assertions passed. Local test/header Git blob hashes matched the uploaded files. UE build and visible behavior remain pending. Lateral motion is restricted to authored clear greybox positions; no navmesh, collision-aware pathfinding, rigged animation, combat or new story branches claimed. No completed patch acceptance.

## P028/P030/P042/P045/P050/P090 — opening NPC schedules and local movement (partial)
Added four six-hour schedule phases, role-specific local waypoints (max 60 cm from home), proximity override, bounded frame steps, player distance guard, a world-static/world-dynamic sphere sweep and speed-driven proxy limb animation. Existing opening reactions and legacy market path retained. Demo clock starts at 08:00, one day per 120 seconds of world time; clock is not saved. Standalone g++ C++17 -Wall -Wextra -Werror test ran successfully: 86,400 combinations and eight targeted checks. Uploaded header and test Git blob hashes matched tested inputs. UE source wiring checked, but engine compilation, obstacle behavior and animation are untested. Not a navmesh or full daily life simulation; no pathfinding around blockers or new rigged animation assets. Run g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningSchedule.cpp -o schedule-test && ./schedule-test. No full patch acceptance claimed.

## P045/P073/P082/P091 — shared persistent opening clock (partial)
Game mode owns one clock starting at day 1 08:00, advancing 12 game minutes per active real second (120 seconds/day), paused in opening menu. NPC schedule and HUD read it. Generated fallback sun and sky change intensity/color with a bounded daylight curve; preexisting authored lights are left untouched, no sky recapture per frame. City welcome event text varies at night. Checkpoint v5 stores absolute integer minute and retains v1–v4 readers (older saves default to 08:00); New Game resets time, F5 saves, F9 restores. Fractional minutes are not persisted, and no automatic periodic checkpoint is added. Standalone C++17 test actually compiled and ran locally with g++ -std=c++17 -Wall -Wextra -Werror: 43,200 minute cases and 11 targeted assertions passed, uploaded header/test blob hashes matched; integration source wiring checked. UE compilation, visible lighting and actual filesystem roundtrip remain pending. No full patch acceptance or new assets claimed.

## P073/P075/P081/P090/P091 — deterministic regional weather (partial)
Added four weather states (clear, mist, rain, dust haze) for opening stage regions, derived from saved absolute minute and stage. Checkpoint v5 unchanged; reload reconstructs the same weather, not a separately saved random state. Existing authored lighting/fog is preserved. Fallback exponential height fog and sun/sky intensity reflect weather; indoor stages suppress fallback fog and rain. Rain is a capped screen-space HUD line preview, not Niagara or world particles. F6 switches between 48 and 20 streaks; setting is session-only. Standalone test actually compiled and executed in the Linux container using g++ -std=c++17 -Wall -Wextra -Werror: 518,400 stage-minute combinations passed, all four weather types observed; uploaded clock/weather/test blob hashes verified against tested files. Integration source wiring inspected. UE compile, render, performance, save roundtrip and real precipitation assets remain pending. No additional dimensions or completed patch acceptance claimed.

## P076/P079/P081/P090/P099 — opening audio layers (partial)
Added deterministic region/day/night/weather/relationship-dependent ambience, weather and score selection; three playback channels with 0.65s fades, bounded outgoing components, missing-asset handling, soft overrides, F7 mute and HUD actual playback count. Checkpoint v5 retained, mix re-derived on restore. Standalone C++17 regression actually compiled and ran: 552,960 mixes/mute cases and eight targeted assertions passed. Python generator actually ran locally: 14 original eight-second PCM16 mono WAV files, valid format, nonzero bounded peaks and zero endpoints verified. Tested source and generator Git blob hashes matched uploaded files. Added non-destructive UE editor import script and packaging instructions (Docs/OPENING_AUDIO.md). WAVs generated in local test directory only; no WAV/uasset binaries committed. UE compilation, asset import, audible quality, playback and packaged acceptance pending. No final sound design, spatial audio, dialogue audio, or completed patch acceptance claimed.

## P052/P077/P078/P080/P083/P090/P099 — opening bilingual dialogue (partial)
Added 16 bilingual records, stage and optional-response selection, language switch F8/click, F10 replay, one voice component, F7 mute, optional named voice assets, and bounded jawOpen morph cue on nearby matching NPCs. Checkpoint format unchanged; selected line re-derived after load. C++17 test actually compiled and ran locally: 224 selections and 9,632 jaw frame cases passed, 16 bilingual records checked. Python offline TTS generator actually generated and validated 16 non-silent English PCM16 mono WAV files; Arabic preflight correctly refused absent installed ar voice. Uploaded tested header, test and generator Git blob hashes matched. No voice binaries or rigged assets committed. Canvas Arabic font/shaping, UE build, audio import/playback and facial animation pending; jaw pulse is not phoneme alignment. Translated dialogue/choices only, not all UI. See Docs/OPENING_DIALOGUE.md. No complete patch acceptance claimed.

## P071/P072/P089/P090/P099 — opening cinematic camera (partial)
Added twelve stage-dependent code-driven camera profiles (2.5–3.5s), eased movement and view-target blending, obstruction query/fallback, F11/click Skip, letterbox/subtitle/progress HUD, input lock and restoration, paused world clock, and existing stage voice integration. New Game and successful main choices start the shot; F9 restore and recovery cancel it. Save format and story branches preserved. Standalone C++17 test actually compiled and executed with g++ -std=c++17 -Wall -Wextra -Werror: 2,892 samples, eight input gate combinations, twelve profiles passed. Tested header and test Git blob hashes matched uploaded versions; source wiring checked. No Level Sequence assets, rigged cutscene animations, rendered shots, or completed patch acceptance claimed. UE compilation and actual camera/obstruction/input/subtitle/audio behavior pending. See Docs/OPENING_CINEMATICS.md.

## P031/P084/P083/P089/P090/P091 — opening map and waypoints (partial)
Added six schematic region anchors, player-centered minimap with live heading, full map and route-derived discovered/undiscovered regions, current objective and selectable local waypoint, distance/direction HUD, M and click/touch hitboxes, modal movement/look/choice lock, paused clock and restoration on close/load/recovery. Checkpoint v5 unchanged; discovery is derived from stage, manual waypoint clears on stage change/load. No fast travel or map-driven branch changes. Standalone C++17 test actually compiled and ran locally with g++ -std=c++17 -Wall -Wextra -Werror: 112 route/region pairs and 18,361 projection points plus targeted branch and waypoint assertions passed. Uploaded test/header Git blobs matched local hashes; source wiring checked. UE compilation, rendering, layout at small resolutions, input and navigation acceptance pending. No real map asset, navmesh, automatic pathfinding, new scene, or completed patch acceptance claimed. See Docs/OPENING_MAP.md.

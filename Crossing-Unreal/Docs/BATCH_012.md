# Batch 012 — NPC reactions and replaceable appearance
Native NPC actors are now spawned with stable IDs and optional real skeletal appearance profiles. The encounter assigns three participants and sends stage events. Procedural proxy arms react during the decision; the selected ally is highlighted. Tick is disabled outside decision/brief selected response. Player profile rejects mismatched character IDs or missing configured animation. No final art, voice, pathfinding, engine test, or packaged build.

Pending: compile on UE5.9; verify three actors and nameplates; E triggers reactions; 1/2 highlights the correct ally; F10 resets; authored profiles remove proxies, incompatible skeleton leaves fallback intact; authored encounter blueprint still receives events.
